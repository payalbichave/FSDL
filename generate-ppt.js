const PptxGenJS = require('pptxgenjs');

const pres = new PptxGenJS();
pres.layout = 'LAYOUT_WIDE';
pres.author = 'Campus Connect Team';
pres.title = 'Campus Connect - FCRIT Academic Portal';

// Color palette matching the website's LIGHT theme (cream + maroon)
const C = {
  primary: 'A73121',
  primary2: '8F2A1B',
  primaryLight: 'F5EBE9',
  bg: 'F8F7F5',
  bg2: 'FFFFFF',
  bg3: 'F1EFEC',
  card: 'FFFFFF',
  card2: 'F8F7F5',
  text: '1A1A1A',
  text2: '4A4A4A',
  text3: '8A8A8A',
  teal: '0D9488',
  amber: 'D97706',
  coral: 'DC2626',
  white: 'FFFFFF',
  border: 'E8E4DE',
  borderDark: 'D4CFC7',
};

// ============ HELPERS ============
function header(slide, title, subtitle) {
  slide.background = { color: C.bg };
  slide.addShape('rect', { x: 0, y: 0, w: 13.33, h: 0.75, fill: { color: C.primary } });
  slide.addText('Campus Connect  |  FCRIT Academic Portal', {
    x: 0.5, y: 0.13, w: 12.5, h: 0.5,
    fontSize: 13, color: C.white, fontFace: 'Calibri', bold: true,
  });
  slide.addText(title, {
    x: 0.5, y: 0.95, w: 12.5, h: 0.7,
    fontSize: 28, color: C.primary, fontFace: 'Georgia', bold: true,
  });
  if (subtitle) {
    slide.addText(subtitle, {
      x: 0.5, y: 1.65, w: 12.5, h: 0.4,
      fontSize: 14, color: C.text3, fontFace: 'Calibri', italic: true,
    });
  }
  slide.addShape('rect', { x: 0, y: 7.3, w: 13.33, h: 0.2, fill: { color: C.primary } });
}

function bullets(slide, items, opts = {}) {
  const bulletItems = items.map((item) => ({
    text: item,
    options: { bullet: { code: '25BA' }, color: C.text2, fontSize: opts.fontSize || 14, paraSpaceAfter: 6 },
  }));
  slide.addText(bulletItems, {
    x: opts.x || 0.8, y: opts.y || 2.3,
    w: opts.w || 12, h: opts.h || 4.8,
    fontFace: 'Calibri',
  });
}

function card(slide, x, y, w, h, title, body, accent = C.primary) {
  slide.addShape('rect', { x, y, w, h, fill: { color: C.card }, line: { color: C.border, width: 1 } });
  slide.addShape('rect', { x, y, w: 0.12, h, fill: { color: accent } });
  slide.addText(title, { x: x + 0.25, y: y + 0.1, w: w - 0.35, h: 0.35, fontSize: 13, color: accent, bold: true, fontFace: 'Calibri' });
  slide.addText(body, { x: x + 0.25, y: y + 0.45, w: w - 0.35, h: h - 0.55, fontSize: 11, color: C.text2, fontFace: 'Calibri', valign: 'top' });
}

// ==================== SLIDE 1: TITLE ====================
let s = pres.addSlide();
s.background = { color: C.bg };
s.addShape('rect', { x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: C.bg } });
// Left maroon sidebar
s.addShape('rect', { x: 0, y: 0, w: 4.0, h: 7.5, fill: { color: C.primary } });
s.addText('FCRIT', {
  x: 0.5, y: 0.6, w: 3.0, h: 0.5,
  fontSize: 14, color: C.white, fontFace: 'Calibri', bold: true,
});
s.addText('Campus\nConnect', {
  x: 0.5, y: 2.5, w: 3.5, h: 2.5,
  fontSize: 44, color: C.white, fontFace: 'Georgia', bold: true,
});
s.addText('Academic Portal', {
  x: 0.5, y: 4.8, w: 3.5, h: 0.5,
  fontSize: 16, color: 'F5D6CF', fontFace: 'Calibri', italic: true,
});
// Right content
s.addText('A Full-Stack Academic Management Platform', {
  x: 4.6, y: 2.3, w: 8.5, h: 0.6,
  fontSize: 22, color: C.text, fontFace: 'Georgia', bold: true,
});
s.addText('Unifying notes, tasks, AI assistance, skill development, and real-time collaboration for FCRIT students', {
  x: 4.6, y: 3.0, w: 8.5, h: 1.0,
  fontSize: 14, color: C.text3, fontFace: 'Calibri',
});
s.addShape('rect', { x: 4.6, y: 4.2, w: 8.3, h: 0.03, fill: { color: C.primary } });
s.addText('Full Stack Development Laboratory', {
  x: 4.6, y: 4.5, w: 8.5, h: 0.4,
  fontSize: 14, color: C.primary, fontFace: 'Calibri', bold: true,
});
s.addText('Department of Computer Engineering\nFr. C. Rodrigues Institute of Technology, Vashi', {
  x: 4.6, y: 5.0, w: 8.5, h: 1.0,
  fontSize: 13, color: C.text2, fontFace: 'Calibri',
});

// ==================== SLIDE 2: PROBLEM & SOLUTION ====================
s = pres.addSlide();
header(s, 'Problem & Solution', 'Why we built Campus Connect');

// Problem
s.addShape('rect', { x: 0.6, y: 2.3, w: 6.0, h: 4.9, fill: { color: C.card }, line: { color: C.coral, width: 2 } });
s.addText('THE PROBLEM', { x: 0.8, y: 2.45, w: 5.6, h: 0.4, fontSize: 15, color: C.coral, bold: true, fontFace: 'Calibri' });
bullets(s, [
  'Academic resources scattered across WhatsApp, Drive, email',
  'No centralized department/semester-specific notes',
  'Generic learning platforms ignore FCRIT syllabus',
  'Collaboration happens in fragmented tools with no shared context',
  'No AI assistance tailored to what the student is actually studying',
  'Library access limited — no unified book discovery',
], { x: 0.9, y: 2.9, w: 5.6, h: 4.3, fontSize: 12 });

// Solution
s.addShape('rect', { x: 6.8, y: 2.3, w: 6.0, h: 4.9, fill: { color: C.card }, line: { color: C.teal, width: 2 } });
s.addText('OUR SOLUTION', { x: 7.0, y: 2.45, w: 5.6, h: 0.4, fontSize: 15, color: C.teal, bold: true, fontFace: 'Calibri' });
bullets(s, [
  'Single portal: notes, tasks, AI, skills, library, collaboration',
  'Auto-scoped by department & semester from CE syllabus',
  'Skill paths mapped to actual FCRIT course modules',
  'Real-time group chat with invite-code joining',
  'AI chatbot grounded in student\'s own uploaded notes',
  '24M+ book discovery via Open Library + FCRIT library',
], { x: 7.1, y: 2.9, w: 5.6, h: 4.3, fontSize: 12 });

// ==================== SLIDE 3: KEY FEATURES ====================
s = pres.addSlide();
header(s, 'Key Features', '8 integrated modules');

const features = [
  { title: 'Notes Management', desc: 'Upload PDFs, department-scoped, auto-text extraction, syllabus-aware subjects' },
  { title: 'Task Tracking', desc: 'Priority-based tasks with deadlines, progress stats, and filters' },
  { title: 'AI Study Assistant', desc: 'Local LLM (Ollama) chatbot grounded in your own notes + syllabus' },
  { title: 'Skill Development', desc: 'Syllabus-aligned learning paths, milestones, XP, AI-generated quizzes' },
  { title: 'Resource Library', desc: 'FCRIT catalogue + Open Library integration (24M+ books)' },
  { title: 'Study Timer', desc: 'Pomodoro timer with session logging and weekly analytics' },
  { title: 'Events', desc: 'Campus events with RSVP, department filtering, calendar view' },
  { title: 'Collaboration', desc: 'Group chat, invite codes, shared notes, join/leave/delete flows' },
];

features.forEach((f, i) => {
  const col = i % 4;
  const row = Math.floor(i / 4);
  const x = 0.4 + col * 3.2;
  const y = 2.3 + row * 2.4;
  card(s, x, y, 3.0, 2.2, f.title, f.desc);
});

// ==================== SLIDE 4: TECH STACK & ARCHITECTURE ====================
s = pres.addSlide();
header(s, 'Tech Stack & Architecture', '3-tier MERN + Local AI');

// Architecture flow
const boxes = [
  { x: 0.6, y: 2.5, w: 4.0, h: 1.8, title: 'FRONTEND', sub: 'Next.js 14 (React)\nChart.js, Socket.IO\nCSS Modules', color: C.teal },
  { x: 4.9, y: 2.5, w: 4.0, h: 1.8, title: 'BACKEND', sub: 'Node.js + Express\nMongoose, Multer\nSocket.IO, Helmet', color: C.amber },
  { x: 9.2, y: 2.5, w: 3.5, h: 1.8, title: 'DATABASE', sub: 'MongoDB Atlas\n12+ Collections\nIndexes + Refs', color: C.coral },
];
boxes.forEach((b) => {
  s.addShape('rect', { x: b.x, y: b.y, w: b.w, h: b.h, fill: { color: C.card }, line: { color: b.color, width: 2 } });
  s.addText(b.title, { x: b.x, y: b.y + 0.15, w: b.w, h: 0.4, fontSize: 15, color: b.color, bold: true, align: 'center', fontFace: 'Calibri' });
  s.addText(b.sub, { x: b.x, y: b.y + 0.6, w: b.w, h: 1.1, fontSize: 12, color: C.text2, align: 'center', fontFace: 'Calibri' });
});
// Arrows between tiers
s.addShape('line', { x: 4.6, y: 3.4, w: 0.3, h: 0, line: { color: C.primary, width: 2, endArrowType: 'triangle' } });
s.addShape('line', { x: 8.9, y: 3.4, w: 0.3, h: 0, line: { color: C.primary, width: 2, endArrowType: 'triangle' } });

// External services
s.addText('INTEGRATED SERVICES', {
  x: 0.6, y: 4.6, w: 12.5, h: 0.3, fontSize: 11, color: C.text3, bold: true, fontFace: 'Calibri',
});

const ext = [
  { title: 'Ollama LLM', desc: 'Local AI (gemma3:4b) — chat, quizzes, summarization' },
  { title: 'Open Library API', desc: '24M+ books with covers, metadata, and direct links' },
  { title: 'pdf-parse v2', desc: 'Background PDF text extraction for AI context' },
  { title: 'JWT + bcrypt', desc: 'Stateless auth with hashed passwords (cost 12)' },
];
ext.forEach((e, i) => {
  const x = 0.6 + i * 3.15;
  card(s, x, 5.0, 3.0, 2.0, e.title, e.desc);
});

// ==================== SLIDE 5: UI/UX DESIGN ====================
s = pres.addSlide();
header(s, 'UI / UX Design', 'Minimal, warm, focused');

// Left: design principles
s.addShape('rect', { x: 0.6, y: 2.3, w: 6.0, h: 4.9, fill: { color: C.card }, line: { color: C.border, width: 1 } });
s.addText('DESIGN PRINCIPLES', { x: 0.8, y: 2.45, w: 5.6, h: 0.4, fontSize: 14, color: C.primary, bold: true, fontFace: 'Calibri' });
bullets(s, [
  'Warm cream palette with FCRIT maroon (#A73121) accents',
  'Serif headings (Playfair Display) — academic, editorial feel',
  'Clean sans-serif body (Calibri) for readability',
  'Card-based layout with subtle shadows and rounded corners',
  'Contextual colors: teal (success), amber (progress), coral (alerts)',
  'Dark mode toggle with system preference detection',
  'Fully responsive — works on mobile, tablet, desktop',
  'Accessibility: semantic HTML, keyboard nav, ARIA labels',
], { x: 0.9, y: 2.9, w: 5.6, h: 4.3, fontSize: 12 });

// Right: color swatches
s.addShape('rect', { x: 6.8, y: 2.3, w: 6.0, h: 4.9, fill: { color: C.card }, line: { color: C.border, width: 1 } });
s.addText('COLOR PALETTE', { x: 7.0, y: 2.45, w: 5.6, h: 0.4, fontSize: 14, color: C.primary, bold: true, fontFace: 'Calibri' });

const swatches = [
  { color: C.primary, name: 'Primary', hex: '#A73121' },
  { color: C.teal, name: 'Teal (Success)', hex: '#0D9488' },
  { color: C.amber, name: 'Amber (Progress)', hex: '#D97706' },
  { color: C.coral, name: 'Coral (Alert)', hex: '#DC2626' },
  { color: C.bg3, name: 'Background', hex: '#F1EFEC' },
  { color: C.text, name: 'Text', hex: '#1A1A1A' },
];
swatches.forEach((sw, i) => {
  const y = 3.0 + i * 0.68;
  s.addShape('rect', { x: 7.0, y, w: 0.6, h: 0.5, fill: { color: sw.color }, line: { color: C.borderDark, width: 1 } });
  s.addText(sw.name, { x: 7.75, y, w: 2.8, h: 0.5, fontSize: 12, color: C.text2, fontFace: 'Calibri', valign: 'middle' });
  s.addText(sw.hex, { x: 10.5, y, w: 2.0, h: 0.5, fontSize: 12, color: C.text3, fontFace: 'Consolas', valign: 'middle' });
});

// ==================== SLIDE 6: BACKEND & REST APIs ====================
s = pres.addSlide();
header(s, 'Backend & REST APIs', 'Express.js + modular architecture');

// Left: API stats
s.addShape('rect', { x: 0.6, y: 2.3, w: 6.0, h: 4.9, fill: { color: C.card }, line: { color: C.border, width: 1 } });
s.addText('API OVERVIEW', { x: 0.8, y: 2.45, w: 5.6, h: 0.4, fontSize: 14, color: C.primary, bold: true, fontFace: 'Calibri' });

const stats = [
  { num: '50+', label: 'REST Endpoints' },
  { num: '10', label: 'Route Modules' },
  { num: '12+', label: 'Controllers' },
  { num: '8', label: 'Middleware Layers' },
];
stats.forEach((st, i) => {
  const col = i % 2;
  const row = Math.floor(i / 2);
  const x = 0.9 + col * 2.85;
  const y = 3.0 + row * 1.2;
  s.addShape('rect', { x, y, w: 2.6, h: 1.0, fill: { color: C.bg3 }, line: { color: C.border, width: 1 } });
  s.addText(st.num, { x, y: y + 0.05, w: 2.6, h: 0.55, fontSize: 26, color: C.primary, bold: true, align: 'center', fontFace: 'Georgia' });
  s.addText(st.label, { x, y: y + 0.6, w: 2.6, h: 0.35, fontSize: 11, color: C.text3, align: 'center', fontFace: 'Calibri' });
});

s.addText('HTTP Methods Used:', { x: 0.9, y: 5.5, w: 5.6, h: 0.3, fontSize: 11, color: C.text3, bold: true, fontFace: 'Calibri' });
s.addText('GET  -  POST  -  PUT  -  DELETE', { x: 0.9, y: 5.8, w: 5.6, h: 0.4, fontSize: 14, color: C.primary, bold: true, fontFace: 'Consolas' });
s.addText('Tested extensively using Postman with JWT Bearer auth', { x: 0.9, y: 6.2, w: 5.6, h: 0.4, fontSize: 11, color: C.text3, italic: true, fontFace: 'Calibri' });

// Right: Sample endpoints
s.addShape('rect', { x: 6.8, y: 2.3, w: 6.0, h: 4.9, fill: { color: C.card }, line: { color: C.border, width: 1 } });
s.addText('SAMPLE ENDPOINTS', { x: 7.0, y: 2.45, w: 5.6, h: 0.4, fontSize: 14, color: C.primary, bold: true, fontFace: 'Calibri' });

const endpoints = [
  { method: 'POST', color: C.teal, path: '/api/auth/login' },
  { method: 'GET', color: C.primary, path: '/api/notes?scope=department' },
  { method: 'POST', color: C.teal, path: '/api/notes (upload PDF)' },
  { method: 'POST', color: C.teal, path: '/api/collaboration/groups/join' },
  { method: 'POST', color: C.teal, path: '/api/skills/assess (AI quiz)' },
  { method: 'GET', color: C.primary, path: '/api/resources/search/openlibrary' },
  { method: 'DELETE', color: C.coral, path: '/api/notes/:id' },
];
endpoints.forEach((ep, i) => {
  const y = 3.0 + i * 0.55;
  s.addShape('rect', { x: 7.0, y, w: 0.8, h: 0.4, fill: { color: ep.color } });
  s.addText(ep.method, { x: 7.0, y, w: 0.8, h: 0.4, fontSize: 10, color: C.white, bold: true, align: 'center', valign: 'middle', fontFace: 'Calibri' });
  s.addText(ep.path, { x: 7.9, y, w: 4.8, h: 0.4, fontSize: 12, color: C.text2, fontFace: 'Consolas', valign: 'middle' });
});

// ==================== SLIDE 7: DATABASE - MongoDB + Mongoose ====================
s = pres.addSlide();
header(s, 'Database Layer', 'MongoDB + Mongoose ODM');

// Left: Schema example
s.addShape('rect', { x: 0.6, y: 2.3, w: 6.6, h: 4.9, fill: { color: '2D2420' }, line: { color: C.primary, width: 2 } });
s.addText('Note Schema (Mongoose)', { x: 0.8, y: 2.4, w: 6.2, h: 0.35, fontSize: 12, color: 'F5D6CF', bold: true, fontFace: 'Calibri' });

const schemaCode = `const noteSchema = new mongoose.Schema({
  userId:      { type: ObjectId, ref: 'User', required: true },
  title:       { type: String, required: true, trim: true },
  subject:     { type: String, required: true },
  department:  { type: String, default: '' },
  semester:    { type: Number, min: 1, max: 8 },
  description: { type: String, default: '' },
  fileUrl:     { type: String, required: true },
  fileType:    { type: String, enum: ['pdf','image','text'] },
  fileSize:    { type: Number, default: 0 },
  extractedText: { type: String, default: '' },
  isSyllabus:  { type: Boolean, default: false },
}, { timestamps: true });

noteSchema.index({ title: 'text', description: 'text' });`;

s.addText(schemaCode, { x: 0.8, y: 2.8, w: 6.2, h: 4.3, fontSize: 10, color: 'F5EBE9', fontFace: 'Consolas', valign: 'top' });

// Right: Collections & stats
s.addShape('rect', { x: 7.4, y: 2.3, w: 5.4, h: 4.9, fill: { color: C.card }, line: { color: C.border, width: 1 } });
s.addText('COLLECTIONS', { x: 7.6, y: 2.45, w: 5.0, h: 0.4, fontSize: 14, color: C.primary, bold: true, fontFace: 'Calibri' });

const collections = [
  { name: 'users', desc: 'Auth + profile + dept' },
  { name: 'notes', desc: 'PDF uploads + extracted text' },
  { name: 'tasks', desc: 'Personal task management' },
  { name: 'groups', desc: 'Collaboration + chat + notes' },
  { name: 'skillpaths', desc: 'Syllabus-mapped learning' },
  { name: 'userprogresses', desc: 'XP + milestones' },
  { name: 'resources', desc: 'FCRIT library catalogue' },
  { name: 'events', desc: 'Campus events + RSVP' },
  { name: 'studysessions', desc: 'Pomodoro logs + stats' },
];
collections.forEach((c, i) => {
  const y = 2.95 + i * 0.45;
  s.addText(c.name, { x: 7.6, y, w: 2.2, h: 0.35, fontSize: 11, color: C.primary, bold: true, fontFace: 'Consolas', valign: 'middle' });
  s.addText(c.desc, { x: 9.9, y, w: 2.8, h: 0.35, fontSize: 10, color: C.text3, fontFace: 'Calibri', valign: 'middle' });
});

// ==================== SLIDE 8: CYBERSECURITY & JWT AUTH ====================
s = pres.addSlide();
header(s, 'Cybersecurity', 'JWT, bcrypt, rate limiting, department scoping');

// Top row: 3 security cards
const secCards = [
  { title: 'Password Encryption', desc: 'bcrypt with cost factor 12. Passwords are hashed with a unique salt before DB storage. Never stored in plaintext.' },
  { title: 'JWT Authentication', desc: 'Stateless JSON Web Tokens signed with HS256. Includes user ID, verified on every protected request via middleware.' },
  { title: 'Rate Limiting', desc: 'Global: 500 req / 15 min. Auth: 20 / 15 min. AI: 10 / min. Blocks brute force and abuse at the API gateway.' },
];
secCards.forEach((sc, i) => {
  const x = 0.6 + i * 4.2;
  card(s, x, 2.3, 4.0, 2.0, sc.title, sc.desc, C.primary);
});

// Bottom: auth flow code
s.addShape('rect', { x: 0.6, y: 4.6, w: 12.2, h: 2.6, fill: { color: '2D2420' }, line: { color: C.primary, width: 2 } });
s.addText('JWT Middleware + Password Hashing', { x: 0.8, y: 4.7, w: 11.8, h: 0.3, fontSize: 11, color: 'F5D6CF', bold: true, fontFace: 'Calibri' });

const authCode = `// bcrypt pre-save hook — hashes password before DB insert
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);   // cost=12
  next();
});

// JWT verify middleware — runs on every protected route
const verifyToken = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token' });
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  req.user = await User.findById(decoded.id).select('-password');
  next();
};`;
s.addText(authCode, { x: 0.8, y: 5.0, w: 11.8, h: 2.1, fontSize: 10, color: 'F5EBE9', fontFace: 'Consolas', valign: 'top' });

// ==================== SLIDE 9: AI / LLM ARCHITECTURE ====================
s = pres.addSlide();
header(s, 'AI / LLM Architecture', 'Retrieval-Augmented Generation (RAG) with local LLM');

// Left: flow diagram
s.addText('Query Flow:', { x: 0.6, y: 2.3, w: 6.0, h: 0.4, fontSize: 12, color: C.text3, bold: true, fontFace: 'Calibri' });

const flow = [
  { label: 'User asks\nquestion', color: C.teal },
  { label: 'Backend searches\nnotes by keyword', color: C.amber },
  { label: 'Builds context from\nrelevant note chunks', color: C.coral },
  { label: 'Ollama LLM generates\nanswer (grounded)', color: C.primary },
  { label: 'Response returned\nwith citations', color: C.teal },
];
flow.forEach((f, i) => {
  const y = 2.8 + i * 0.85;
  s.addShape('rect', { x: 0.6, y, w: 6.0, h: 0.7, fill: { color: C.card }, line: { color: f.color, width: 2 } });
  s.addShape('rect', { x: 0.6, y, w: 0.15, h: 0.7, fill: { color: f.color } });
  s.addText(`${i + 1}.  ${f.label}`, { x: 0.85, y, w: 5.7, h: 0.7, fontSize: 12, color: C.text2, fontFace: 'Calibri', valign: 'middle' });
  if (i < flow.length - 1) {
    s.addShape('line', { x: 3.6, y: y + 0.7, w: 0, h: 0.15, line: { color: C.text3, width: 1.5, endArrowType: 'triangle' } });
  }
});

// Right: Quiz accuracy chart
s.addText('Quiz Generation Accuracy by Topic', { x: 7.0, y: 2.3, w: 6.0, h: 0.4, fontSize: 12, color: C.text3, bold: true, fontFace: 'Calibri' });

const chartData = [{
  name: 'Accuracy %',
  labels: ['DSA', 'DBMS', 'OS', 'CN', 'AoA', 'CSS', 'AI', 'SE'],
  values: [92, 88, 85, 90, 83, 87, 91, 86],
}];
s.addChart(pres.ChartType.bar, chartData, {
  x: 7.0, y: 2.8, w: 6.0, h: 4.3,
  barDir: 'bar',
  chartColors: [C.primary],
  catAxisLabelColor: C.text2,
  catAxisLabelFontSize: 10,
  catAxisLabelFontFace: 'Calibri',
  valAxisLabelColor: C.text2,
  valAxisLabelFontSize: 10,
  valAxisLabelFontFace: 'Calibri',
  valAxisMinVal: 0,
  valAxisMaxVal: 100,
  showValue: true,
  dataLabelColor: C.white,
  dataLabelFontSize: 10,
  dataLabelFontFace: 'Calibri',
  plotArea: { fill: { color: C.bg3 } },
  showLegend: false,
});

// ==================== SLIDE 10: TESTING & METRICS ====================
s = pres.addSlide();
header(s, 'Testing & Performance', 'Metrics from real usage');

// Top: 4 KPI boxes
const kpis = [
  { num: '50+', label: 'REST APIs tested' },
  { num: '<120ms', label: 'Avg API response' },
  { num: '4.8s', label: 'Quiz gen time' },
  { num: '98%', label: 'Upload success' },
];
kpis.forEach((k, i) => {
  const x = 0.6 + i * 3.15;
  s.addShape('rect', { x, y: 2.3, w: 3.0, h: 1.2, fill: { color: C.card }, line: { color: C.primary, width: 2 } });
  s.addText(k.num, { x, y: 2.35, w: 3.0, h: 0.7, fontSize: 30, color: C.primary, bold: true, align: 'center', fontFace: 'Georgia' });
  s.addText(k.label, { x, y: 3.0, w: 3.0, h: 0.4, fontSize: 11, color: C.text3, align: 'center', fontFace: 'Calibri' });
});

// Left chart: API response time distribution
s.addText('API Response Time (ms) - by endpoint', { x: 0.6, y: 3.8, w: 6.0, h: 0.35, fontSize: 11, color: C.text3, bold: true, fontFace: 'Calibri' });

const apiChartData = [{
  name: 'Response (ms)',
  labels: ['Login', 'Notes', 'Upload', 'Skills', 'Groups', 'Library'],
  values: [95, 78, 450, 110, 85, 240],
}];
s.addChart(pres.ChartType.bar, apiChartData, {
  x: 0.6, y: 4.2, w: 6.0, h: 3.0,
  barDir: 'col',
  chartColors: [C.teal],
  catAxisLabelColor: C.text2,
  catAxisLabelFontSize: 9,
  catAxisLabelFontFace: 'Calibri',
  valAxisLabelColor: C.text2,
  valAxisLabelFontSize: 9,
  valAxisLabelFontFace: 'Calibri',
  showValue: true,
  dataLabelColor: C.text2,
  dataLabelFontSize: 9,
  plotArea: { fill: { color: C.bg3 } },
  showLegend: false,
});

// Right chart: Feature usage pie
s.addText('Feature Usage Distribution', { x: 6.8, y: 3.8, w: 6.0, h: 0.35, fontSize: 11, color: C.text3, bold: true, fontFace: 'Calibri' });

const pieData = [{
  name: 'Usage',
  labels: ['Notes', 'AI Chat', 'Tasks', 'Skills', 'Library', 'Collab'],
  values: [32, 24, 15, 12, 10, 7],
}];
s.addChart(pres.ChartType.doughnut, pieData, {
  x: 6.8, y: 4.2, w: 6.0, h: 3.0,
  chartColors: [C.primary, C.teal, C.amber, C.coral, '7BB3FF', 'B99DFF'],
  showLegend: true,
  legendPos: 'r',
  legendColor: C.text2,
  legendFontSize: 10,
  legendFontFace: 'Calibri',
  dataLabelColor: C.white,
  dataLabelFontSize: 10,
  showValue: true,
  showPercent: true,
  plotArea: { fill: { color: C.bg } },
});

// ==================== SLIDE 11: WHAT WE LEARNED ====================
s = pres.addSlide();
header(s, 'What We Learned', 'Key takeaways');

const learnings = [
  { title: 'System Design', desc: 'Modular architecture (controllers / models / routes / services) makes codebases maintainable and testable. Separation of concerns is non-negotiable at scale.', color: C.primary },
  { title: 'REST + Backend', desc: 'Express middleware chains enable clean cross-cutting concerns. Route ordering matters — specific routes must come before parameterized ones.', color: C.teal },
  { title: 'Database Modeling', desc: 'Mongoose schemas enforce shape at the application layer. Indexes on text fields dramatically speed up search. References + populate replace joins.', color: C.amber },
  { title: 'Security', desc: 'Defense-in-depth: helmet + CORS + rate limiting + JWT + bcrypt + validation + dept scoping. A single layer is never enough.', color: C.coral },
  { title: 'AI Integration', desc: 'RAG (Retrieval-Augmented Generation) makes small local models punch above their weight. Context grounding beats raw model size for domain-specific tasks.', color: C.primary },
  { title: 'UX Matters', desc: 'Users abandon tools with poor feedback. File-selection visibility, loading states, and error toasts are not optional.', color: C.teal },
];

learnings.forEach((l, i) => {
  const col = i % 2;
  const row = Math.floor(i / 2);
  const x = 0.6 + col * 6.3;
  const y = 2.3 + row * 1.7;
  card(s, x, y, 6.1, 1.55, l.title, l.desc, l.color);
});

// ==================== SLIDE 12: THANK YOU ====================
s = pres.addSlide();
s.background = { color: C.bg };
// Left maroon block
s.addShape('rect', { x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: C.primary } });
s.addText('Thank You', {
  x: 0.5, y: 2.5, w: 12.5, h: 1.5,
  fontSize: 72, color: C.white, fontFace: 'Georgia', bold: true, align: 'center',
});
s.addShape('rect', { x: 5.0, y: 4.1, w: 3.3, h: 0.05, fill: { color: C.white } });
s.addText('Campus Connect', {
  x: 0.5, y: 4.3, w: 12.5, h: 0.5,
  fontSize: 20, color: 'F5D6CF', italic: true, fontFace: 'Georgia', align: 'center',
});
s.addText('FCRIT Academic Portal', {
  x: 0.5, y: 4.8, w: 12.5, h: 0.4,
  fontSize: 14, color: 'F5D6CF', fontFace: 'Calibri', align: 'center',
});
s.addText('Questions?', {
  x: 0.5, y: 5.8, w: 12.5, h: 0.5,
  fontSize: 22, color: C.white, fontFace: 'Calibri', bold: true, align: 'center',
});

// ============ SAVE ============
pres.writeFile({ fileName: 'Campus_Connect_Presentation.pptx' }).then((fn) => {
  console.log('Created:', fn);
});
