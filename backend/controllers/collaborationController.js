const Group = require('../models/Group');

// GET /api/collaboration/groups
const getGroups = async (req, res) => {
  try {
    const groups = await Group.find({ members: req.user._id })
      .populate('members', 'name email')
      .populate('notes', 'title subject fileUrl');
    res.json(groups);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/collaboration/groups
const createGroup = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ message: 'Group name required' });
    const group = await Group.create({ name, creator: req.user._id, members: [req.user._id] });
    res.status(201).json(group);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/collaboration/groups/:id/members
const addMember = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    if (group.creator.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Only the creator can add members' });

    const { userId } = req.body;
    if (!group.members.includes(userId)) group.members.push(userId);
    await group.save();
    res.json(group);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/collaboration/groups/:id/messages
const sendMessage = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    if (!group.members.includes(req.user._id))
      return res.status(403).json({ message: 'Not a member of this group' });

    group.messages.push({ sender: req.user._id, text: req.body.text });
    await group.save();
    res.json(group.messages[group.messages.length - 1]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/collaboration/groups/:id/notes
const shareNote = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    const { noteId } = req.body;
    if (!group.notes.includes(noteId)) group.notes.push(noteId);
    await group.save();
    res.json(group);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getGroups, createGroup, addMember, sendMessage, shareNote };
