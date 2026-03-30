const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { verifyToken } = require('../middleware/authMiddleware');
const {
  getNotes, createNote, getNoteById, updateNote, deleteNote,
} = require('../controllers/notesController');

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    const unique = `${req.user._id}-${Date.now()}${path.extname(file.originalname)}`;
    cb(null, unique);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = /pdf|jpeg|jpg|png|gif|txt/;
  const ext = allowed.test(path.extname(file.originalname).toLowerCase());
  const mime = allowed.test(file.mimetype);
  if (ext && mime) cb(null, true);
  else cb(new Error('Only PDF, images, and text files are allowed'));
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 50 * 1024 * 1024 } });

router.route('/').get(verifyToken, getNotes).post(verifyToken, upload.single('file'), createNote);
router.route('/:id')
  .get(verifyToken, getNoteById)
  .put(verifyToken, updateNote)
  .delete(verifyToken, deleteNote);

module.exports = router;
