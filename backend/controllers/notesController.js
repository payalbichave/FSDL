const Note = require('../models/Note');
const path = require('path');
const fs = require('fs');

// GET /api/notes
// By default returns user's own notes. With ?scope=department shows all notes
// from the same department+semester (shared notes from peers).
const getNotes = async (req, res) => {
  try {
    const { subject, search, scope } = req.query;
    let query;

    if (scope === 'department') {
      // Show all notes from same department + semester (community notes)
      query = {
        department: req.user.department,
        semester: req.user.semester,
      };
    } else {
      // Default: user's own notes
      query = { userId: req.user._id };
    }

    if (subject) query.subject = subject;
    if (search) query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
    const notes = await Note.find(query).sort({ createdAt: -1 }).populate('userId', 'name');
    res.json(notes);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Helper: parse subject-like lines from extracted syllabus text
function parseSubjectsFromText(text) {
  if (!text) return [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const candidates = [];
  const skipPatterns = [/unit/i, /module/i, /syllabus/i, /semester/i, /course code/i, /credits/i, /scheme/i, /objective/i, /^\d+\./];
  for (const line of lines) {
    if (line.length < 3 || line.length > 80) continue;
    if (skipPatterns.some((p) => p.test(line))) continue;
    // Lines with mostly punctuation or digits aren't subjects
    const letters = (line.match(/[A-Za-z]/g) || []).length;
    const digits = (line.match(/\d/g) || []).length;
    if (letters < 3) continue;
    if (digits > letters) continue;
    // Exclude lines that are full sentences (contain many words and verbs)
    const wordCount = line.split(/\s+/).length;
    if (wordCount > 8) continue;
    // Reject lines that look like headings like "Course Outcomes" or "Recommended Text"
    if (/outcome|reference|recommended|textbook|prerequisite/i.test(line)) continue;
    candidates.push(line.replace(/^[\d\-\.\)\(\s]+/, '').trim());
  }
  // Deduplicate while preserving order
  return [...new Set(candidates)].slice(0, 12);
}

// POST /api/notes
const createNote = async (req, res) => {
  try {
    const { title, subject, description } = req.body;
    if (!req.file) return res.status(400).json({ message: 'File is required' });

    const ext = path.extname(req.file.originalname).toLowerCase();
    const fileType = ['.jpg', '.jpeg', '.png', '.gif'].includes(ext)
      ? 'image'
      : ext === '.txt'
      ? 'text'
      : 'pdf';

    // Detect syllabus by filename/title/description
    const lowerName = (req.file.originalname || '').toLowerCase();
    const isSyllabus = /syllabus/i.test(title || '') || /syllabus/i.test(description || '') || /syllabus/i.test(lowerName);

    // Save note immediately (don't block on PDF extraction)
    const note = await Note.create({
      userId: req.user._id,
      title,
      subject,
      department: req.user.department,
      semester: req.user.semester,
      description,
      fileUrl: `/uploads/${req.file.filename}`,
      fileType,
      fileSize: req.file.size,
      extractedText: '',
      isSyllabus: !!isSyllabus,
    });

    // Respond immediately so upload doesn't hang
    res.status(201).json(note);

    // Extract text in the background (don't await — fire and forget)
    setImmediate(async () => {
      try {
        const { extractNoteContent } = require('../services/pdfExtractor');
        const extracted = await extractNoteContent(req.file.path, fileType);
        if (extracted) {
          await Note.findByIdAndUpdate(note._id, { extractedText: extracted });
        }
      } catch (e) {
        console.error('[Notes] Background text extraction failed:', e.message);
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/notes/:id
const getNoteById = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ message: 'Note not found' });
    const isOwner = note.userId.toString() === req.user._id.toString();
    const sameDept = note.department && note.department === req.user.department;
    if (!isOwner && !sameDept) return res.status(403).json({ message: 'Access denied — this note belongs to another department' });
    res.json(note);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/notes/:id
const updateNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ message: 'Note not found' });
    if (note.userId.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorised' });

    const updated = await Note.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/notes/:id
const deleteNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ message: 'Note not found' });
    if (note.userId.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorised' });

    const filePath = path.join(__dirname, '..', note.fileUrl);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    await note.deleteOne();
    res.json({ message: 'Note deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/notes/:id/download
const downloadNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ message: 'Note not found' });
    // Allow download if: own note OR same department
    const isOwner = note.userId.toString() === req.user._id.toString();
    const sameDept = note.department && note.department === req.user.department;
    if (!isOwner && !sameDept) return res.status(403).json({ message: 'Access denied — this note belongs to another department' });
    const filePath = path.join(__dirname, '..', note.fileUrl);
    if (!fs.existsSync(filePath)) return res.status(404).json({ message: 'File not found on server' });
    const ext = path.extname(note.fileUrl) || (note.fileType === 'pdf' ? '.pdf' : '');
    res.download(filePath, note.title + ext);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Semester-wise subjects for Computer Engineering (from FCRIT syllabus)
const CE_SUBJECTS_BY_SEM = {
  1: ['Engineering Mathematics-I', 'Engineering Physics-I', 'Engineering Chemistry-I', 'Engineering Mechanics', 'Basic Electrical Engineering', 'Programming Laboratory-I (C)', 'Basic Workshop Practice-I', 'Universal Human Values'],
  2: ['Engineering Mathematics-II', 'Engineering Physics-II', 'Engineering Chemistry-II', 'Professional Communication', 'Basic Electronics Engineering', 'Engineering Graphics', 'Programming Laboratory-II (Java)', 'Basic Workshop Practice-II', 'Indian Knowledge System'],
  3: ['Engineering Mathematics-III', 'Discrete Structures & Graph Theory', 'Data Structures', 'Database Management System', 'Data Structures Laboratory', 'Database Laboratory', 'Python Programming Laboratory', 'Mini Project-1A', 'Product Design'],
  4: ['Engineering Mathematics-IV', 'Analysis of Algorithms', 'Operating System', 'Computer Network', 'Algorithms Laboratory', 'Operating System Laboratory', 'Computer Network Laboratory', 'Web Development Laboratory', 'Mini Project-1B', 'Environment & Sustainability'],
  5: ['Theoretical Computer Science', 'Software Engineering', 'Software Engineering Laboratory', 'Program Elective-I', 'Mini Project-2A', 'Entrepreneurship'],
  6: ['Cryptography & System Security', 'System Security Laboratory', 'IoT & Cloud Computing Laboratory', 'Full Stack Development Laboratory', 'Program Elective-II', 'Mini Project-2B', 'Research Methodology'],
  7: ['Artificial Intelligence', 'Computational Laboratory', 'Data Engineering Laboratory', 'Program Elective-III', 'Program Elective-IV', 'Open Elective-I', 'Major Project-A', 'Financial Planning'],
  8: ['Program Elective-V', 'Open Elective-II', 'Major Project-B', 'Internship'],
};

// GET /api/notes/subjects — derive a subject list from the departmental syllabus
const getSyllabusSubjects = async (req, res) => {
  try {
    const semester = req.user.semester;
    const dept = (req.user.department || '').toLowerCase();

    // If Computer Engineering, return syllabus-mapped subjects
    if (dept.includes('computer')) {
      const sem = parseInt(semester, 10);
      if (CE_SUBJECTS_BY_SEM[sem]) {
        return res.json({ subjects: CE_SUBJECTS_BY_SEM[sem] });
      }
      // If semester not matched, return all CE subjects flattened
      const all = [...new Set(Object.values(CE_SUBJECTS_BY_SEM).flat())];
      return res.json({ subjects: all });
    }

    // For other departments, try uploaded syllabus notes
    let syllabusNote = await Note.findOne({ department: req.user.department, semester: req.user.semester, isSyllabus: true });
    if (!syllabusNote) {
      syllabusNote = await Note.findOne({
        department: req.user.department,
        semester: req.user.semester,
        $or: [
          { title: { $regex: /syllabus/i } },
          { description: { $regex: /syllabus/i } },
          { fileUrl: { $regex: /syllabus/i } },
        ],
      });
    }

    if (syllabusNote && syllabusNote.extractedText && syllabusNote.extractedText.length > 20) {
      const subjects = parseSubjectsFromText(syllabusNote.extractedText);
      if (subjects.length) return res.json({ subjects });
    }

    // Fallback: distinct subjects user has uploaded
    const ownSubjects = await Note.find({ userId: req.user._id }).distinct('subject');
    if (ownSubjects && ownSubjects.length) return res.json({ subjects: ownSubjects });

    // Final fallback
    return res.json({ subjects: ['General'] });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getNotes, createNote, getNoteById, updateNote, deleteNote, downloadNote, getSyllabusSubjects };
