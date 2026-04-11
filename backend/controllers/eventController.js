const Event = require('../models/Event');

// GET /api/events
// Shows events relevant to user's department by default, or all with ?all=true
const getEvents = async (req, res) => {
  try {
    const { type, upcoming, all } = req.query;
    const query = {};
    if (type) query.type = type;
    if (upcoming === 'true') query.date = { $gte: new Date() };
    else query.date = { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) };

    // Department scoping: show events from user's dept + events with no dept (open to all)
    if (all !== 'true' && req.user.department) {
      query.$or = [
        { department: req.user.department },
        { department: { $in: ['', null] } },
        { department: { $exists: false } },
      ];
    }

    const events = await Event.find(query)
      .sort({ date: 1 })
      .populate('creator', 'name')
      .populate('attendees', 'name');
    res.json(events);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/events/:id
const getEventById = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('creator', 'name email')
      .populate('attendees', 'name');
    if (!event) return res.status(404).json({ message: 'Event not found' });
    res.json(event);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/events
const createEvent = async (req, res) => {
  try {
    const { title, description, type, subject, date, startTime, endTime, location, isOnline, meetLink, maxAttendees, department } = req.body;
    if (!title || !date || !startTime) return res.status(400).json({ message: 'Title, date and start time required' });

    const event = await Event.create({
      title, description, type, subject, date, startTime, endTime,
      location, isOnline, meetLink, maxAttendees,
      department: department || req.user.department || '',
      creator: req.user._id,
      attendees: [req.user._id],
    });

    const populated = await event.populate('creator', 'name');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/events/:id/rsvp — join/leave an event
const rsvpEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    const userId = req.user._id.toString();
    const isAttending = event.attendees.some((a) => a.toString() === userId);

    if (isAttending) {
      event.attendees = event.attendees.filter((a) => a.toString() !== userId);
    } else {
      if (event.maxAttendees > 0 && event.attendees.length >= event.maxAttendees) {
        return res.status(400).json({ message: 'Event is full' });
      }
      event.attendees.push(req.user._id);
    }

    await event.save();
    const populated = await event.populate(['creator', 'attendees']);
    res.json({ event: populated, action: isAttending ? 'left' : 'joined' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/events/:id
const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    if (event.creator.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorised' });
    await event.deleteOne();
    res.json({ message: 'Event deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getEvents, getEventById, createEvent, rsvpEvent, deleteEvent };
