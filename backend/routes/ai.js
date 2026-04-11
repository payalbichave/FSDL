const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/authMiddleware');
const { getHealth, getChats, getChatById, sendMessage, streamMessage, summarizeNote, generateQuiz, deleteChat } = require('../controllers/aiController');

router.get('/health', getHealth);                       // public — check Ollama status
router.get('/chats', verifyToken, getChats);
router.get('/chats/:id', verifyToken, getChatById);
router.post('/chat', verifyToken, sendMessage);
router.post('/chat/stream', verifyToken, streamMessage);
router.post('/summarize', verifyToken, summarizeNote);
router.post('/quiz', verifyToken, generateQuiz);
router.delete('/chats/:id', verifyToken, deleteChat);

module.exports = router;
