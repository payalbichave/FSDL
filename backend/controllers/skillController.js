const SkillPath = require('../models/SkillPath');
const UserProgress = require('../models/UserProgress');
const Note = require('../models/Note');
const { chat } = require('../services/ollamaService');

// GET /api/skills/paths
const getPaths = async (req, res) => {
  try {
    const { category, difficulty } = req.query;
    const query = {};
    if (category) query.category = category;
    if (difficulty) query.difficulty = difficulty;
    const paths = await SkillPath.find(query).sort({ name: 1 });
    res.json(paths);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/skills/paths/:id
const getPathById = async (req, res) => {
  try {
    const path = await SkillPath.findById(req.params.id);
    if (!path) return res.status(404).json({ message: 'Skill path not found' });
    res.json(path);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/skills/progress — all user progress
const getUserProgress = async (req, res) => {
  try {
    const progress = await UserProgress.find({ userId: req.user._id })
      .populate('skillPathId');
    res.json(progress);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/skills/enroll/:pathId — start a skill path
const enrollPath = async (req, res) => {
  try {
    const path = await SkillPath.findById(req.params.pathId);
    if (!path) return res.status(404).json({ message: 'Skill path not found' });

    const existing = await UserProgress.findOne({ userId: req.user._id, skillPathId: path._id });
    if (existing) return res.json(existing);

    const progress = await UserProgress.create({
      userId: req.user._id,
      skillPathId: path._id,
    });
    res.status(201).json(progress);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/skills/progress/:pathId/complete/:milestoneId — mark milestone complete
const completeMilestone = async (req, res) => {
  try {
    const { pathId, milestoneId } = req.params;
    const progress = await UserProgress.findOne({ userId: req.user._id, skillPathId: pathId });
    if (!progress) return res.status(404).json({ message: 'Not enrolled in this path' });

    if (!progress.completedMilestones.includes(milestoneId)) {
      progress.completedMilestones.push(milestoneId);
      progress.xpEarned += 25; // 25 XP per milestone

      // Check if path is fully complete
      const skillPath = await SkillPath.findById(pathId);
      if (skillPath && progress.completedMilestones.length >= skillPath.milestones.length) {
        progress.completedAt = new Date();
        progress.xpEarned += 100; // bonus XP for completing path
      }

      progress.currentMilestone = progress.completedMilestones.length;
      await progress.save();
    }

    res.json(progress);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/skills/assess — AI-powered topic-level quiz grounded in user's notes & syllabus
const assessSkill = async (req, res) => {
  try {
    const { pathId, milestoneId } = req.body;
    const skillPath = await SkillPath.findById(pathId);
    if (!skillPath) return res.status(404).json({ message: 'Skill path not found' });

    // Find the specific milestone/topic if provided
    let topic = null;
    if (milestoneId) {
      topic = skillPath.milestones.find((m) => m._id.toString() === milestoneId);
    }

    const topicName = topic ? topic.title : skillPath.name;
    const topicDesc = topic ? topic.description : skillPath.description;

    // Build lightweight context from notes (limit to 1 best-matching note, 1000 chars)
    const topicKeywords = topicName.toLowerCase().split(/[\s,&\-]+/).filter((w) => w.length > 2);
    let notesContext = '';
    let notesUsed = [];

    if (topicKeywords.length) {
      const regexPattern = topicKeywords.map((t) => `(${t})`).join('|');
      const notes = await Note.find({
        department: req.user.department,
        extractedText: { $exists: true, $ne: '' },
        $or: [
          { subject: { $regex: regexPattern, $options: 'i' } },
          { title: { $regex: regexPattern, $options: 'i' } },
        ],
      }).sort({ createdAt: -1 }).limit(2).select('title subject extractedText');

      for (const note of notes) {
        const text = note.extractedText;
        // Find the most relevant 800-char chunk
        let best = '';
        for (const kw of topicKeywords) {
          const idx = text.toLowerCase().indexOf(kw);
          if (idx !== -1) { best = text.substring(Math.max(0, idx - 100), idx + 700); break; }
        }
        if (best) {
          notesContext += best + '\n';
          notesUsed.push({ title: note.title, subject: note.subject });
        }
      }
    }

    // Keep context compact — max 1500 chars total
    if (notesContext.length > 1500) notesContext = notesContext.substring(0, 1500);

    const contextLine = notesContext
      ? `\nReference material:\n${notesContext}`
      : '';

    // Random seed ensures different questions each time
    const seed = Math.floor(Math.random() * 9000) + 1000;
    const messages = [
      {
        role: 'system',
        content: `Generate 5 unique MCQs on "${topicName}" (${topicDesc}) for ${skillPath.difficulty} level. Variation seed: ${seed}.${contextLine}
Return ONLY JSON: [{"question":"...","options":["A","B","C","D"],"correct":0,"explanation":"..."}]`,
      },
      { role: 'user', content: `${topicName} — quiz set #${seed}` },
    ];

    const raw = await chat(messages, { temperature: 0.5, num_predict: 1200, seed });
    let quiz;
    try {
      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      quiz = JSON.parse(jsonMatch ? jsonMatch[0] : raw);
    } catch {
      quiz = [];
    }

    res.json({
      quiz,
      pathName: skillPath.name,
      topicName: topic ? topic.title : null,
      notesUsed,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/skills/stats — user's overall skill stats
const getSkillStats = async (req, res) => {
  try {
    const progress = await UserProgress.find({ userId: req.user._id }).populate('skillPathId');
    const totalXP = progress.reduce((sum, p) => sum + p.xpEarned, 0);
    const completedPaths = progress.filter((p) => p.completedAt).length;
    const activePaths = progress.filter((p) => !p.completedAt).length;

    // Category breakdown
    const categories = {};
    progress.forEach((p) => {
      if (p.skillPathId) {
        const cat = p.skillPathId.category;
        if (!categories[cat]) categories[cat] = { enrolled: 0, completed: 0, xp: 0 };
        categories[cat].enrolled++;
        if (p.completedAt) categories[cat].completed++;
        categories[cat].xp += p.xpEarned;
      }
    });

    res.json({ totalXP, completedPaths, activePaths, totalEnrolled: progress.length, categories });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/skills/seed — seed skill paths (CE syllabus-aligned)
const seedPaths = async (req, res) => {
  try {
    const force = req.body.force || req.query.force;
    const count = await SkillPath.countDocuments();
    if (count > 0 && !force) return res.json({ message: `Already seeded (${count} paths exist). Pass ?force=1 to reseed.` });
    if (count > 0 && force) {
      await SkillPath.deleteMany({});
      await UserProgress.deleteMany({});
    }

    const paths = [
      // ── Semester 3 ──
      {
        name: 'Data Structures',
        description: 'Master arrays, linked lists, trees, graphs, and hashing — core of Sem 3 CEPCC303.',
        category: 'academic', icon: '🏗️', difficulty: 'intermediate', estimatedHours: 60,
        tags: ['DSA', 'Sem-3', 'CEPCC303'],
        milestones: [
          { title: 'Arrays & Strings', description: 'Array operations, searching, sorting, two-pointer techniques.', order: 1, resources: ['CLRS Chapter 1-2', 'GeeksForGeeks Arrays'] },
          { title: 'Linked Lists', description: 'Singly, doubly, circular linked lists and their operations.', order: 2, resources: ['Visualgo - Linked List'] },
          { title: 'Stacks & Queues', description: 'Stack/queue implementations, applications (infix-postfix, BFS).', order: 3, resources: ['GeeksForGeeks Stacks'] },
          { title: 'Trees & BST', description: 'Binary trees, BST, AVL trees, tree traversals.', order: 4, resources: ['Visualgo - BST'] },
          { title: 'Graphs', description: 'BFS, DFS, shortest path, MST algorithms.', order: 5, resources: ['CP-Algorithms Graph'] },
          { title: 'Hashing & Heaps', description: 'Hash tables, collision handling, priority queues, heap sort.', order: 6, resources: ['GeeksForGeeks Hashing'] },
        ],
      },
      {
        name: 'Database Management System',
        description: 'Relational databases, SQL, normalization, and transactions — Sem 3 CEPCC304.',
        category: 'academic', icon: '🗄️', difficulty: 'intermediate', estimatedHours: 45,
        tags: ['DBMS', 'SQL', 'Sem-3', 'CEPCC304'],
        milestones: [
          { title: 'ER Model & Relational Model', description: 'Entity-Relationship diagrams, relational algebra, mapping ER to tables.', order: 1, resources: ['Database System Concepts - Silberschatz'] },
          { title: 'SQL Mastery', description: 'DDL, DML, joins, subqueries, aggregate functions, views.', order: 2, resources: ['W3Schools SQL', 'SQLZoo'] },
          { title: 'Normalization', description: '1NF, 2NF, 3NF, BCNF — functional dependencies and decomposition.', order: 3, resources: ['GeeksForGeeks Normalization'] },
          { title: 'Transactions & Concurrency', description: 'ACID properties, serializability, locking protocols, deadlock handling.', order: 4, resources: ['Database System Concepts Ch. 15-16'] },
          { title: 'Indexing & Query Optimization', description: 'B+ trees, hashing, query plans, cost estimation.', order: 5, resources: ['PostgreSQL EXPLAIN docs'] },
        ],
      },
      {
        name: 'Discrete Structures & Graph Theory',
        description: 'Mathematical foundations for CS — logic, sets, relations, graph theory. Sem 3 CEPCC302.',
        category: 'academic', icon: '🔢', difficulty: 'intermediate', estimatedHours: 50,
        tags: ['DSGT', 'Math', 'Sem-3', 'CEPCC302'],
        milestones: [
          { title: 'Propositional & Predicate Logic', description: 'Truth tables, logical equivalences, quantifiers, proof techniques.', order: 1, resources: ['Discrete Mathematics - Rosen Ch. 1'] },
          { title: 'Sets, Relations & Functions', description: 'Set operations, equivalence relations, partial orders, functions.', order: 2, resources: ['Discrete Mathematics - Rosen Ch. 2, 9'] },
          { title: 'Counting & Combinatorics', description: 'Permutations, combinations, pigeonhole principle, inclusion-exclusion.', order: 3, resources: ['Discrete Mathematics - Rosen Ch. 6'] },
          { title: 'Graph Theory', description: 'Graph types, Euler/Hamilton paths, planar graphs, coloring, trees.', order: 4, resources: ['Discrete Mathematics - Rosen Ch. 10-11'] },
          { title: 'Algebraic Structures', description: 'Groups, rings, lattices, Boolean algebra basics.', order: 5, resources: ['Discrete Mathematics - Rosen Ch. 12-13'] },
        ],
      },
      // ── Semester 4 ──
      {
        name: 'Analysis of Algorithms',
        description: 'Algorithm design paradigms, complexity analysis, NP-completeness — Sem 4 CEPCC406.',
        category: 'academic', icon: '⚡', difficulty: 'intermediate', estimatedHours: 55,
        tags: ['AoA', 'Algorithms', 'Sem-4', 'CEPCC406'],
        milestones: [
          { title: 'Asymptotic Analysis', description: 'Big-O, Omega, Theta, recurrence relations, Master theorem.', order: 1, resources: ['CLRS Chapter 3-4'] },
          { title: 'Divide & Conquer', description: 'Merge sort, quick sort, matrix multiplication, closest pair.', order: 2, resources: ['CLRS Chapter 4'] },
          { title: 'Greedy Algorithms', description: 'Activity selection, Huffman coding, Kruskal, Prim, Dijkstra.', order: 3, resources: ['CLRS Chapter 16'] },
          { title: 'Dynamic Programming', description: 'Knapsack, LCS, matrix chain, Floyd-Warshall, Bellman-Ford.', order: 4, resources: ['CLRS Chapter 15'] },
          { title: 'Backtracking & Branch-Bound', description: 'N-Queens, subset sum, graph coloring, traveling salesman.', order: 5, resources: ['GeeksForGeeks Backtracking'] },
          { title: 'NP-Completeness', description: 'P vs NP, reductions, NP-complete problems, approximation algorithms.', order: 6, resources: ['CLRS Chapter 34'] },
        ],
      },
      {
        name: 'Operating System',
        description: 'Process management, memory, file systems, synchronization — Sem 4 CEPCC407.',
        category: 'academic', icon: '🖥️', difficulty: 'intermediate', estimatedHours: 50,
        tags: ['OS', 'Sem-4', 'CEPCC407'],
        milestones: [
          { title: 'Process Management', description: 'Process states, PCB, scheduling algorithms (FCFS, SJF, RR, Priority).', order: 1, resources: ['Galvin OS Ch. 3-5'] },
          { title: 'Threads & Synchronization', description: 'Multithreading, mutex, semaphores, monitors, deadlock detection.', order: 2, resources: ['Galvin OS Ch. 6-8'] },
          { title: 'Memory Management', description: 'Paging, segmentation, virtual memory, page replacement algorithms.', order: 3, resources: ['Galvin OS Ch. 9-10'] },
          { title: 'File Systems & I/O', description: 'File allocation methods, directory structures, disk scheduling.', order: 4, resources: ['Galvin OS Ch. 11-13'] },
          { title: 'Linux Lab Practice', description: 'Shell scripting, process commands, system calls in C.', order: 5, resources: ['Linux man pages', 'FCRIT OS Lab Manual'] },
        ],
      },
      {
        name: 'Computer Network',
        description: 'Network layers, protocols, TCP/IP, routing — Sem 4 CEPCC408.',
        category: 'academic', icon: '🌐', difficulty: 'intermediate', estimatedHours: 50,
        tags: ['CN', 'Networking', 'Sem-4', 'CEPCC408'],
        milestones: [
          { title: 'Network Models & Physical Layer', description: 'OSI & TCP/IP models, transmission media, multiplexing.', order: 1, resources: ['Forouzan Ch. 1-3'] },
          { title: 'Data Link Layer', description: 'Framing, error detection/correction, flow control, MAC protocols.', order: 2, resources: ['Forouzan Ch. 10-13'] },
          { title: 'Network Layer & Routing', description: 'IP addressing, subnetting, CIDR, RIP, OSPF, BGP.', order: 3, resources: ['Forouzan Ch. 18-22'] },
          { title: 'Transport Layer', description: 'TCP vs UDP, congestion control, sliding window, three-way handshake.', order: 4, resources: ['Forouzan Ch. 23-24'] },
          { title: 'Application Layer & Security', description: 'DNS, HTTP, FTP, SMTP, basics of network security.', order: 5, resources: ['Forouzan Ch. 25-28'] },
        ],
      },
      // ── Semester 5 ──
      {
        name: 'Software Engineering',
        description: 'SDLC, design patterns, testing, project management — Sem 5 CEPCC510.',
        category: 'academic', icon: '📐', difficulty: 'intermediate', estimatedHours: 40,
        tags: ['SE', 'Sem-5', 'CEPCC510'],
        milestones: [
          { title: 'SDLC Models', description: 'Waterfall, Agile, Spiral, V-model — when to use which.', order: 1, resources: ['Pressman Ch. 1-4'] },
          { title: 'Requirements Engineering', description: 'SRS document, use cases, user stories, requirement elicitation.', order: 2, resources: ['Pressman Ch. 5-7'] },
          { title: 'System Design', description: 'UML diagrams, architectural patterns, design principles (SOLID).', order: 3, resources: ['Pressman Ch. 9-12'] },
          { title: 'Testing & Quality', description: 'Unit, integration, system testing, black-box/white-box, TDD.', order: 4, resources: ['Pressman Ch. 17-20'] },
          { title: 'Project Management', description: 'Estimation (COCOMO, FP), risk management, configuration management.', order: 5, resources: ['Pressman Ch. 23-26'] },
        ],
      },
      {
        name: 'Theoretical Computer Science',
        description: 'Automata, formal languages, Turing machines — Sem 5 CEPCC509.',
        category: 'academic', icon: '🧮', difficulty: 'advanced', estimatedHours: 45,
        tags: ['TCS', 'TOC', 'Sem-5', 'CEPCC509'],
        milestones: [
          { title: 'Finite Automata', description: 'DFA, NFA, epsilon-NFA, equivalence, minimization.', order: 1, resources: ['Ullman - Introduction to Automata Theory Ch. 2-3'] },
          { title: 'Regular Expressions & Languages', description: 'RE to FA conversion, pumping lemma for regular languages.', order: 2, resources: ['Ullman Ch. 3-4'] },
          { title: 'Context-Free Grammars', description: 'CFG, parse trees, ambiguity, CNF, GNF.', order: 3, resources: ['Ullman Ch. 5-6'] },
          { title: 'Pushdown Automata', description: 'PDA design, equivalence with CFG, pumping lemma for CFL.', order: 4, resources: ['Ullman Ch. 6-7'] },
          { title: 'Turing Machines', description: 'TM design, decidability, halting problem, reducibility.', order: 5, resources: ['Ullman Ch. 8-9'] },
        ],
      },
      // ── Semester 6 ──
      {
        name: 'Cryptography & System Security',
        description: 'Encryption, authentication, network security protocols — Sem 6 CEPCC611.',
        category: 'academic', icon: '🔒', difficulty: 'intermediate', estimatedHours: 45,
        tags: ['CSS', 'Security', 'Sem-6', 'CEPCC611'],
        milestones: [
          { title: 'Classical Cryptography', description: 'Caesar, Vigenere, Playfair, Hill cipher, transposition techniques.', order: 1, resources: ['Stallings Ch. 2-3'] },
          { title: 'Symmetric Key Cryptography', description: 'DES, AES, block cipher modes, stream ciphers.', order: 2, resources: ['Stallings Ch. 4-6'] },
          { title: 'Public Key Cryptography', description: 'RSA, Diffie-Hellman, ElGamal, elliptic curve basics.', order: 3, resources: ['Stallings Ch. 9-10'] },
          { title: 'Hash Functions & Digital Signatures', description: 'SHA, HMAC, digital signatures, certificate authorities, PKI.', order: 4, resources: ['Stallings Ch. 11-14'] },
          { title: 'Network Security', description: 'SSL/TLS, IPSec, firewalls, IDS, email security (PGP, S/MIME).', order: 5, resources: ['Stallings Ch. 16-20'] },
        ],
      },
      // ── Semester 7 ──
      {
        name: 'Artificial Intelligence',
        description: 'Search, knowledge representation, ML fundamentals — Sem 7 CEPCC712.',
        category: 'academic', icon: '🤖', difficulty: 'advanced', estimatedHours: 55,
        tags: ['AI', 'ML', 'Sem-7', 'CEPCC712'],
        milestones: [
          { title: 'Intelligent Agents & Search', description: 'Agent types, uninformed search (BFS, DFS), informed search (A*, heuristics).', order: 1, resources: ['Russell & Norvig Ch. 2-4'] },
          { title: 'Adversarial Search & Games', description: 'Minimax, alpha-beta pruning, Monte Carlo tree search.', order: 2, resources: ['Russell & Norvig Ch. 5'] },
          { title: 'Knowledge Representation', description: 'Propositional logic, first-order logic, inference, ontologies.', order: 3, resources: ['Russell & Norvig Ch. 7-9'] },
          { title: 'Machine Learning Basics', description: 'Supervised/unsupervised learning, decision trees, neural network fundamentals.', order: 4, resources: ['Russell & Norvig Ch. 18-20'] },
          { title: 'NLP & Computer Vision Intro', description: 'Text processing, sentiment analysis, image classification basics.', order: 5, resources: ['Stanford CS224N', 'Stanford CS231N'] },
        ],
      },
      // ── Practical / Lab Skill Paths ──
      {
        name: 'Python Programming',
        description: 'Python fundamentals to advanced — aligned with Sem 3 CESBL301 lab.',
        category: 'technical', icon: '🐍', difficulty: 'beginner', estimatedHours: 35,
        tags: ['Python', 'Lab', 'Sem-3', 'CESBL301'],
        milestones: [
          { title: 'Python Basics', description: 'Variables, data types, control flow, functions, modules.', order: 1, resources: ['Python.org Tutorial'] },
          { title: 'OOP in Python', description: 'Classes, inheritance, polymorphism, magic methods.', order: 2, resources: ['Real Python OOP Guide'] },
          { title: 'Data Structures in Python', description: 'Lists, dicts, sets, comprehensions, generators, iterators.', order: 3, resources: ['Python Data Structures'] },
          { title: 'File Handling & Libraries', description: 'File I/O, CSV, JSON, NumPy, Pandas, Matplotlib basics.', order: 4, resources: ['Kaggle Learn Python'] },
          { title: 'Mini Projects', description: 'Build CLI tools, data analysis scripts, web scraper.', order: 5, resources: ['GitHub Python Projects'] },
        ],
      },
      {
        name: 'Full Stack Web Development',
        description: 'HTML/CSS/JS to React + Node.js — aligned with Sem 4 & 6 web/FSD labs.',
        category: 'technical', icon: '💻', difficulty: 'intermediate', estimatedHours: 80,
        tags: ['Web', 'FullStack', 'Sem-4', 'Sem-6', 'CESBL402', 'CESBL603'],
        milestones: [
          { title: 'HTML, CSS & Responsive Design', description: 'Semantic HTML, CSS Grid/Flexbox, media queries.', order: 1, resources: ['MDN Web Docs'] },
          { title: 'JavaScript & DOM', description: 'ES6+, async/await, DOM manipulation, event handling, Fetch API.', order: 2, resources: ['javascript.info'] },
          { title: 'React.js', description: 'Components, state, hooks, routing, context API.', order: 3, resources: ['React.dev docs'] },
          { title: 'Node.js & Express', description: 'REST APIs, middleware, authentication (JWT), file uploads.', order: 4, resources: ['Express.js docs'] },
          { title: 'MongoDB & Mongoose', description: 'Schema design, CRUD, aggregation, indexing.', order: 5, resources: ['MongoDB University'] },
          { title: 'Deployment', description: 'Git, Docker basics, CI/CD, deploying to Vercel/Railway.', order: 6, resources: ['Vercel docs'] },
        ],
      },
    ];

    await SkillPath.insertMany(paths);
    res.json({ message: `Seeded ${paths.length} skill paths` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getPaths, getPathById, getUserProgress, enrollPath, completeMilestone, assessSkill, getSkillStats, seedPaths };
