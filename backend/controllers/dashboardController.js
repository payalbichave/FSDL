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
    const subjectBreakdown = await Note.aggregate([
      { $match: { userId } },
      { $group: { _id: '$subject', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    res.json({
      stats: { totalNotes, completedTasks, pendingTasks },
      recentNotes,
      recentTasks,
      subjectBreakdown,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getDashboard };
