const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/authMiddleware');
const { logSession, getSessions, getStats } = require('../controllers/studyTimerController');

router.post('/session', verifyToken, logSession);
router.get('/sessions', verifyToken, getSessions);
router.get('/stats', verifyToken, getStats);

module.exports = router;
