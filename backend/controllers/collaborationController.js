const Group = require('../models/Group');

const populateGroup = (query) =>
  query
    .populate('members', 'name email')
    .populate('notes', 'title subject fileUrl')
    .populate('messages.sender', 'name email');

// GET /api/collaboration/groups
const getGroups = async (req, res) => {
  try {
    const groups = await populateGroup(
      Group.find({ members: req.user._id })
    );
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
    const populated = await populateGroup(Group.findById(group._id));
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/collaboration/groups/:id
const deleteGroup = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    if (group.creator.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Only the creator can delete this group' });
    await Group.findByIdAndDelete(req.params.id);
    res.json({ message: 'Group deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/collaboration/groups/join — join via invite code
const joinGroup = async (req, res) => {
  try {
    const { inviteCode } = req.body;
    if (!inviteCode) return res.status(400).json({ message: 'Invite code required' });
    const group = await Group.findOne({ inviteCode: inviteCode.toUpperCase() });
    if (!group) return res.status(404).json({ message: 'Invalid invite code' });
    if (group.members.some((m) => m.toString() === req.user._id.toString())) {
      const populated = await populateGroup(Group.findById(group._id));
      return res.json(populated);
    }
    group.members.push(req.user._id);
    await group.save();
    const populated = await populateGroup(Group.findById(group._id));
    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/collaboration/groups/:id/leave
const leaveGroup = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    if (group.creator.toString() === req.user._id.toString())
      return res.status(400).json({ message: 'Creator cannot leave. Delete the group instead.' });
    group.members = group.members.filter((m) => m.toString() !== req.user._id.toString());
    await group.save();
    res.json({ message: 'Left the group' });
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
    if (!group.members.some((m) => m.toString() === userId)) group.members.push(userId);
    await group.save();
    const populated = await populateGroup(Group.findById(group._id));
    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/collaboration/groups/:id/messages
const sendMessage = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    if (!group.members.some((m) => m.toString() === req.user._id.toString()))
      return res.status(403).json({ message: 'Not a member of this group' });

    group.messages.push({ sender: req.user._id, text: req.body.text });
    await group.save();
    const lastMsg = group.messages[group.messages.length - 1];
    res.json({ _id: lastMsg._id, sender: { _id: req.user._id, name: req.user.name }, text: lastMsg.text, createdAt: lastMsg.createdAt });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/collaboration/groups/:id/notes
const shareNote = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    if (!group.members.some((m) => m.toString() === req.user._id.toString()))
      return res.status(403).json({ message: 'Not a member of this group' });
    const { noteId } = req.body;
    if (!group.notes.some((n) => n.toString() === noteId)) group.notes.push(noteId);
    await group.save();
    const populated = await populateGroup(Group.findById(group._id));
    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/collaboration/groups/:id/notes/:noteId
const unshareNote = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    group.notes = group.notes.filter((n) => n.toString() !== req.params.noteId);
    await group.save();
    const populated = await populateGroup(Group.findById(group._id));
    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getGroups, createGroup, deleteGroup, joinGroup, leaveGroup, addMember, sendMessage, shareNote, unshareNote };
