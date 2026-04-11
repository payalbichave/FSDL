const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/authMiddleware');
const {
  getGroups, createGroup, deleteGroup, joinGroup, leaveGroup,
  addMember, sendMessage, shareNote, unshareNote,
} = require('../controllers/collaborationController');

router.route('/groups').get(verifyToken, getGroups).post(verifyToken, createGroup);
router.post('/groups/join', verifyToken, joinGroup);        // must be before :id routes
router.delete('/groups/:id', verifyToken, deleteGroup);
router.post('/groups/:id/leave', verifyToken, leaveGroup);
router.post('/groups/:id/members', verifyToken, addMember);
router.post('/groups/:id/messages', verifyToken, sendMessage);
router.post('/groups/:id/notes', verifyToken, shareNote);
router.delete('/groups/:id/notes/:noteId', verifyToken, unshareNote);

module.exports = router;
