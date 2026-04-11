const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { verifyToken } = require('../middleware/authMiddleware');
const {
  getNotes, createNote, getNoteById, updateNote, deleteNote, downloadNote, getSyllabusSubjects,
} = require('../controllers/notesController');

// Ensure uploads dir exists
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}${path.extname(file.originalname)}`;
    cb(null, unique);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedExt = /\.(pdf|jpe?g|png|gif|txt)$/i;
  const allowedMime = /^(application\/pdf|image\/(jpeg|png|gif)|text\/plain)$/;
  if (allowedExt.test(path.extname(file.originalname)) && allowedMime.test(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF, images, and text files are allowed'));
  }
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 50 * 1024 * 1024 } });

// IMPORTANT: /subjects MUST come BEFORE /:id to avoid matching "subjects" as an id
router.get('/subjects', verifyToken, getSyllabusSubjects);

router.get('/', verifyToken, getNotes);
router.post('/', verifyToken, upload.single('file'), createNote);

router.get('/:id/download', verifyToken, downloadNote);
router.get('/:id', verifyToken, getNoteById);
router.put('/:id', verifyToken, updateNote);
router.delete('/:id', verifyToken, deleteNote);

module.exports = router;
