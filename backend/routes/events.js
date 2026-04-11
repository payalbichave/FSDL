const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/authMiddleware');
const { getEvents, getEventById, createEvent, rsvpEvent, deleteEvent } = require('../controllers/eventController');

router.get('/', verifyToken, getEvents);
router.get('/:id', verifyToken, getEventById);
router.post('/', verifyToken, createEvent);
router.post('/:id/rsvp', verifyToken, rsvpEvent);
router.delete('/:id', verifyToken, deleteEvent);

module.exports = router;
