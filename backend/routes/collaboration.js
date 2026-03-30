const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/authMiddleware');
const {
  getGroups, createGroup, addMember, sendMessage, shareNote,
} = require('../controllers/collaborationController');

router.route('/groups').get(verifyToken, getGroups).post(verifyToken, createGroup);
router.post('/groups/:id/members', verifyToken, addMember);
router.post('/groups/:id/messages', verifyToken, sendMessage);
router.post('/groups/:id/notes', verifyToken, shareNote);

module.exports = router;
