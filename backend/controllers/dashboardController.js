const mongoose = require('mongoose');
const Note = require('../models/Note');
const Task = require('../models/Task');

// GET /api/dashboard
const getDashboard = async (req, res) => {
  try {
    const userId = req.user._id;

    const [totalNotes, completedTasks, pendingTasks] = await Promise.all([
      Note.countDocuments({ userId }),
      Task.countDocuments({ userId, status: 'completed' }),
      Task.countDocuments({ userId, status: 'pending' }),
    ]);

    // Weekly activity — last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentNotes = await Note.find({ userId, createdAt: { $gte: sevenDaysAgo } })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title subject createdAt');

    const recentTasks = await Task.find({ userId, updatedAt: { $gte: sevenDaysAgo } })
      .sort({ updatedAt: -1 })
      .limit(5)
      .select('title status updatedAt');

    // Subject breakdown
    const userObjectId = new mongoose.Types.ObjectId(userId);
    const subjectBreakdown = await Note.aggregate([
      { $match: { userId: userObjectId } },
      { $group: { _id: '$subject', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Weekly task completion data
    const weeklyActivity = await Task.aggregate([
      { $match: { userId: userObjectId, status: 'completed', updatedAt: { $gte: sevenDaysAgo } } },
      { $group: { _id: { $dayOfWeek: '$updatedAt' }, count: { $sum: 1 } } },
      { $sort: { '_id': 1 } },
    ]);

    // Map to day labels
    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weeklyTasks = dayLabels.map((label, i) => {
      const found = weeklyActivity.find((w) => w._id === i + 1);
      return { day: label, tasks: found ? found.count : 0 };
    });

    const weeklyNotes = await Note.aggregate([
      { $match: { userId: userObjectId, createdAt: { $gte: sevenDaysAgo } } },
      { $group: { _id: { $dayOfWeek: '$createdAt' }, count: { $sum: 1 } } },
      { $sort: { '_id': 1 } },
    ]);

    const weeklyNotesData = dayLabels.map((label, i) => {
      const found = weeklyNotes.find((w) => w._id === i + 1);
      return { day: label, notes: found ? found.count : 0 };
    });

    // Count department peers
    const User = require('../models/User');
    const deptPeers = req.user.department
      ? await User.countDocuments({ department: req.user.department, semester: req.user.semester, _id: { $ne: userId } })
      : 0;

    res.json({
      stats: { totalNotes, completedTasks, pendingTasks },
      department: req.user.department,
      semester: req.user.semester,
      deptPeers,
      recentNotes,
      recentTasks,
      subjectBreakdown,
      weeklyTasks,
      weeklyNotesData,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getDashboard };
