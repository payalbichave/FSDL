const Resource = require('../models/Resource');
const https = require('https');

// GET /api/resources
// Supports ?department= filter; defaults to user's own department if not specified
const getResources = async (req, res) => {
  try {
    const { search, subject, type, fcrit, sort, department } = req.query;
    const query = {};

    // Department scoping: show resources relevant to user's department + general ones
    const dept = department || req.user?.department || '';
    if (dept && !subject && !search) {
      // Map department to relevant library subjects
      const deptMap = {
        'Computer Engineering': ['Computer Science', 'Mathematics', 'General Engineering'],
        'Information Technology': ['Computer Science', 'Mathematics', 'General Engineering'],
        'Computer Science and Engineering': ['Computer Science', 'Mathematics', 'General Engineering'],
        'Electronics and Telecommunication Engineering': ['Electronics', 'Mathematics', 'General Engineering'],
        'Electrical Engineering': ['Electronics', 'Mathematics', 'General Engineering'],
        'Mechanical Engineering': ['Mechanical', 'Mathematics', 'General Engineering'],
      };
      const relevantSubjects = deptMap[dept] || [];
      if (relevantSubjects.length) {
        query.$or = [{ subject: { $in: relevantSubjects } }, { subject: 'Humanities' }, { subject: 'English' }];
      }
    }

    if (subject) query.subject = subject;
    if (type) query.type = type;
    if (fcrit === 'true') query.isFCRIT = true;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { author: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } },
      ];
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'rating') sortObj = { avgRating: -1 };
    if (sort === 'title') sortObj = { title: 1 };

    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 30;
    const skip = (page - 1) * limit;

    const [resources, total] = await Promise.all([
      Resource.find(query).sort(sortObj).populate('uploadedBy', 'name').skip(skip).limit(limit),
      Resource.countDocuments(query),
    ]);
    res.json({ resources, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/resources/:id
const getResourceById = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id)
      .populate('uploadedBy', 'name')
      .populate('reviews.userId', 'name');
    if (!resource) return res.status(404).json({ message: 'Resource not found' });
    res.json(resource);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/resources
const createResource = async (req, res) => {
  try {
    const { title, author, type, subject, description, url, isbn, tags, isFCRIT, shelfLocation } = req.body;
    if (!title || !subject) return res.status(400).json({ message: 'Title and subject are required' });

    const resource = await Resource.create({
      title, author, type, subject, description, url, isbn,
      tags: tags || [],
      isFCRIT: isFCRIT || false,
      shelfLocation: shelfLocation || '',
      uploadedBy: req.user._id,
    });
    res.status(201).json(resource);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/resources/:id/review
const addReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    if (!rating || rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating 1-5 required' });

    const resource = await Resource.findById(req.params.id);
    if (!resource) return res.status(404).json({ message: 'Resource not found' });

    // Check if user already reviewed
    const existing = resource.reviews.find((r) => r.userId.toString() === req.user._id.toString());
    if (existing) {
      existing.rating = rating;
      existing.comment = comment || '';
    } else {
      resource.reviews.push({ userId: req.user._id, rating, comment: comment || '' });
    }

    // Recalculate average
    const total = resource.reviews.reduce((sum, r) => sum + r.rating, 0);
    resource.avgRating = Math.round((total / resource.reviews.length) * 10) / 10;
    resource.totalRatings = resource.reviews.length;

    await resource.save();
    res.json(resource);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/resources/:id
const deleteResource = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) return res.status(404).json({ message: 'Resource not found' });
    if (resource.uploadedBy?.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorised' });
    await resource.deleteOne();
    res.json({ message: 'Resource deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/resources/seed — seed FCRIT library data (run once)
const seedFCRIT = async (req, res) => {
  try {
    const count = await Resource.countDocuments({ isFCRIT: true });
    if (count > 0) return res.json({ message: `Already seeded (${count} FCRIT resources exist)` });

    const fcritResources = [
      // Computer Science & IT
      { title: 'Introduction to Algorithms', author: 'Thomas H. Cormen, Charles E. Leiserson', type: 'book', subject: 'Computer Science', description: 'Comprehensive textbook covering a broad range of algorithms in depth.', isbn: '978-0262033848', tags: ['algorithms', 'data-structures', 'DSA'], isFCRIT: true, shelfLocation: 'CS-A1-01', available: true },
      { title: 'Operating System Concepts', author: 'Abraham Silberschatz', type: 'book', subject: 'Computer Science', description: 'Fundamental concepts of operating systems including processes, memory, and file systems.', isbn: '978-1118063330', tags: ['operating-systems', 'OS'], isFCRIT: true, shelfLocation: 'CS-A1-05', available: true },
      { title: 'Computer Networks', author: 'Andrew S. Tanenbaum', type: 'book', subject: 'Computer Science', description: 'Structured approach to computer networking from physical layer to application layer.', isbn: '978-0132126953', tags: ['networking', 'CN', 'protocols'], isFCRIT: true, shelfLocation: 'CS-A2-01', available: true },
      { title: 'Database System Concepts', author: 'Abraham Silberschatz, Henry F. Korth', type: 'book', subject: 'Computer Science', description: 'Comprehensive coverage of database design, languages, and system implementation.', isbn: '978-0078022159', tags: ['database', 'SQL', 'DBMS'], isFCRIT: true, shelfLocation: 'CS-A2-08', available: true },
      { title: 'Design Patterns: Elements of Reusable OO Software', author: 'Erich Gamma, Richard Helm', type: 'book', subject: 'Computer Science', description: 'Classic Gang of Four design patterns book for software engineering.', isbn: '978-0201633610', tags: ['design-patterns', 'OOP', 'software-engineering'], isFCRIT: true, shelfLocation: 'CS-B1-03', available: true },
      { title: 'Artificial Intelligence: A Modern Approach', author: 'Stuart Russell, Peter Norvig', type: 'book', subject: 'Computer Science', description: 'The leading textbook in AI covering search, knowledge, planning, and machine learning.', isbn: '978-0136042594', tags: ['AI', 'machine-learning', 'artificial-intelligence'], isFCRIT: true, shelfLocation: 'CS-B2-01', available: true },
      { title: 'Clean Code: A Handbook of Agile Software Craftsmanship', author: 'Robert C. Martin', type: 'book', subject: 'Computer Science', description: 'Best practices for writing clean, maintainable, and efficient code.', isbn: '978-0132350884', tags: ['clean-code', 'best-practices', 'software-engineering'], isFCRIT: true, shelfLocation: 'CS-B1-07', available: true },
      { title: 'Data Structures and Algorithms Made Easy', author: 'Narasimha Karumanchi', type: 'book', subject: 'Computer Science', description: 'Data structures and algorithmic puzzles with solutions in multiple languages.', isbn: '978-8192107554', tags: ['DSA', 'data-structures', 'interview-prep'], isFCRIT: true, shelfLocation: 'CS-A1-03', available: true },

      // Mathematics
      { title: 'Higher Engineering Mathematics', author: 'B.S. Grewal', type: 'book', subject: 'Mathematics', description: 'Comprehensive engineering mathematics covering calculus, linear algebra, and differential equations.', isbn: '978-8174091956', tags: ['engineering-math', 'calculus', 'linear-algebra'], isFCRIT: true, shelfLocation: 'MATH-A1-01', available: true },
      { title: 'Discrete Mathematics and Its Applications', author: 'Kenneth H. Rosen', type: 'book', subject: 'Mathematics', description: 'Discrete math fundamentals including logic, sets, relations, graphs, and combinatorics.', isbn: '978-0073383095', tags: ['discrete-math', 'logic', 'graph-theory'], isFCRIT: true, shelfLocation: 'MATH-A1-05', available: true },
      { title: 'Probability and Statistics for Engineers', author: 'Richard A. Johnson', type: 'book', subject: 'Mathematics', description: 'Probability theory and statistical methods for engineering applications.', isbn: '978-0321766564', tags: ['probability', 'statistics', 'engineering'], isFCRIT: true, shelfLocation: 'MATH-A2-01', available: true },

      // Electronics & Electrical
      { title: 'Electronic Devices and Circuit Theory', author: 'Robert L. Boylestad', type: 'book', subject: 'Electronics', description: 'Comprehensive coverage of electronic devices including diodes, transistors, and amplifiers.', isbn: '978-0132622264', tags: ['electronics', 'circuits', 'semiconductor'], isFCRIT: true, shelfLocation: 'EC-A1-01', available: true },
      { title: 'Signals and Systems', author: 'Alan V. Oppenheim', type: 'book', subject: 'Electronics', description: 'Fundamental concepts in signals and systems analysis for ECE students.', isbn: '978-0138147570', tags: ['signals', 'systems', 'DSP'], isFCRIT: true, shelfLocation: 'EC-A2-01', available: true },
      { title: 'Digital Logic and Computer Design', author: 'M. Morris Mano', type: 'book', subject: 'Electronics', description: 'Digital design principles covering Boolean algebra, combinational and sequential circuits.', isbn: '978-8131714508', tags: ['digital-logic', 'computer-design', 'boolean'], isFCRIT: true, shelfLocation: 'EC-A1-08', available: true },

      // Mechanical Engineering
      { title: 'Engineering Mechanics: Statics & Dynamics', author: 'R.C. Hibbeler', type: 'book', subject: 'Mechanical', description: 'Foundational mechanics covering statics, dynamics, and applications in engineering.', isbn: '978-0133915426', tags: ['mechanics', 'statics', 'dynamics'], isFCRIT: true, shelfLocation: 'ME-A1-01', available: true },
      { title: 'Thermodynamics: An Engineering Approach', author: 'Yunus A. Cengel', type: 'book', subject: 'Mechanical', description: 'Applied thermodynamics with real-world engineering examples and problem-solving.', isbn: '978-0073398174', tags: ['thermodynamics', 'heat-transfer', 'energy'], isFCRIT: true, shelfLocation: 'ME-A2-01', available: true },

      // E-Resources (linked to FCRIT subscriptions)
      { title: 'IEEE Xplore Digital Library', author: 'IEEE', type: 'journal', subject: 'Computer Science', description: 'Access 5M+ full-text documents — 295+ journals, 4M+ conference papers, 12K+ standards. FCRIT institutional access.', url: 'https://ieeexplore.ieee.org/', tags: ['IEEE', 'research', 'journals', 'papers'], isFCRIT: true, shelfLocation: 'Online', available: true },
      { title: 'ASME Digital Collection', author: 'ASME', type: 'journal', subject: 'Mechanical', description: 'American Society of Mechanical Engineers — codes, standards, and technical publications.', url: 'https://asmedigitalcollection.asme.org/', tags: ['ASME', 'mechanical', 'standards'], isFCRIT: true, shelfLocation: 'Online', available: true },
      { title: 'Springer Engineering eBooks', author: 'Springer', type: 'ebook', subject: 'Computer Science', description: 'Leading global scientific, technical and medical eBook collection for researchers.', url: 'https://link.springer.com/', tags: ['springer', 'ebooks', 'research'], isFCRIT: true, shelfLocation: 'Online', available: true },
      { title: 'Pearson eLibrary', author: 'Pearson', type: 'ebook', subject: 'Computer Science', description: 'Digital course books accessible across devices with analytics-driven learning experience.', url: 'https://elibrary.in.pearson.com/', tags: ['pearson', 'ebooks', 'textbooks'], isFCRIT: true, shelfLocation: 'Online', available: true },
      { title: 'NPTEL Video Lectures', author: 'IIT/IISc Faculty', type: 'video', subject: 'Computer Science', description: 'Free online courses and video lectures from IIT and IISc professors on various engineering topics.', url: 'https://nptel.ac.in/', tags: ['NPTEL', 'video-lectures', 'IIT', 'free'], isFCRIT: true, shelfLocation: 'Online', available: true },
      { title: 'ShodhGanga — Indian Theses Repository', author: 'INFLIBNET', type: 'paper', subject: 'Computer Science', description: 'Repository of Indian theses and dissertations for research reference.', url: 'https://shodhganga.inflibnet.ac.in/', tags: ['thesis', 'research', 'dissertation'], isFCRIT: true, shelfLocation: 'Online', available: true },

      // General
      { title: 'Engineering Drawing', author: 'N.D. Bhatt', type: 'book', subject: 'General Engineering', description: 'Comprehensive textbook on engineering drawing principles and practices.', isbn: '978-9380358178', tags: ['drawing', 'graphics', 'visualization'], isFCRIT: true, shelfLocation: 'GEN-A1-01', available: true },
      { title: 'Professional Ethics and Human Values', author: 'R.R. Gaur, R. Sangal', type: 'book', subject: 'Humanities', description: 'Textbook on professional ethics, human values, and social responsibility in engineering.', isbn: '978-8131732632', tags: ['ethics', 'values', 'humanities'], isFCRIT: true, shelfLocation: 'HUM-A1-01', available: true },
      { title: 'Technical Communication', author: 'Meenakshi Raman', type: 'book', subject: 'English', description: 'Technical writing and communication skills for engineering students.', isbn: '978-0198065272', tags: ['english', 'communication', 'technical-writing'], isFCRIT: true, shelfLocation: 'HUM-A1-05', available: true },
    ];

    await Resource.insertMany(fcritResources);
    res.json({ message: `Seeded ${fcritResources.length} FCRIT library resources` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/resources/search/openlibrary?q=...&page=1
const searchOpenLibrary = async (req, res) => {
  try {
    const { q, page = 1, subject } = req.query;
    if (!q && !subject) return res.status(400).json({ message: 'Query or subject required' });

    const searchQuery = q || subject;
    const offset = ((parseInt(page, 10) || 1) - 1) * 20;
    const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(searchQuery)}&offset=${offset}&limit=20&fields=key,title,author_name,first_publish_year,cover_i,subject,isbn,number_of_pages_median,ratings_average`;

    const data = await new Promise((resolve, reject) => {
      https.get(url, (resp) => {
        let body = '';
        resp.on('data', (chunk) => (body += chunk));
        resp.on('end', () => {
          try { resolve(JSON.parse(body)); }
          catch { reject(new Error('Failed to parse Open Library response')); }
        });
      }).on('error', reject);
    });

    const books = (data.docs || []).map((doc) => ({
      olKey: doc.key,
      title: doc.title,
      author: (doc.author_name || []).join(', '),
      year: doc.first_publish_year,
      coverId: doc.cover_i,
      coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : null,
      isbn: (doc.isbn || [])[0] || '',
      pages: doc.number_of_pages_median,
      rating: doc.ratings_average ? Math.round(doc.ratings_average * 10) / 10 : null,
      subjects: (doc.subject || []).slice(0, 5),
      url: `https://openlibrary.org${doc.key}`,
    }));

    res.json({ books, total: data.numFound || 0, page: parseInt(page, 10), query: searchQuery });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getResources, getResourceById, createResource, addReview, deleteResource, seedFCRIT, searchOpenLibrary };
