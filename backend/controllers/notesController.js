const Note = require('../models/Note');
const path = require('path');
const fs = require('fs');

// GET /api/notes
const getNotes = async (req, res) => {
  try {
    const { subject, search } = req.query;
    const query = { userId: req.user._id };
    if (subject) query.subject = subject;
    if (search) query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
    const notes = await Note.find(query).sort({ createdAt: -1 });
    res.json(notes);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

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

    const note = await Note.create({
      userId: req.user._id,
      title,
      subject,
      description,
      fileUrl: `/uploads/${req.file.filename}`,
      fileType,
      fileSize: req.file.size,
    });
    res.status(201).json(note);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/notes/:id
const getNoteById = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ message: 'Note not found' });
    if (note.userId.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorised' });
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

module.exports = { getNotes, createNote, getNoteById, updateNote, deleteNote };
