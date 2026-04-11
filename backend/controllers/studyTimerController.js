const StudySession = require('../models/StudySession');

// POST /api/study/session — log a study session
const logSession = async (req, res) => {
  try {
    const { subject, duration, type } = req.body;
    if (!duration || duration < 1) return res.status(400).json({ message: 'Duration is required (minutes)' });

    const session = await StudySession.create({
      userId: req.user._id,
      subject: subject || 'General',
      duration,
      type: type || 'pomodoro',
    });
    res.status(201).json(session);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/study/sessions — user's sessions with optional date range
const getSessions = async (req, res) => {
  try {
    const { days } = req.query;
    const query = { userId: req.user._id };
    if (days) {
      const since = new Date();
      since.setDate(since.getDate() - parseInt(days));
      query.date = { $gte: since };
    }
    const sessions = await StudySession.find(query).sort({ date: -1 }).limit(100);
    res.json(sessions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/study/stats — study analytics
const getStats = async (req, res) => {
  try {
    const userId = req.user._id;
    const mongoose = require('mongoose');
    const userObjectId = new mongoose.Types.ObjectId(userId);

    // Total stats
    const allSessions = await StudySession.find({ userId });
    const totalMinutes = allSessions.reduce((sum, s) => sum + s.duration, 0);
    const totalSessions = allSessions.length;

    // Today's study time
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todaySessions = allSessions.filter((s) => new Date(s.date) >= today);
    const todayMinutes = todaySessions.reduce((sum, s) => sum + s.duration, 0);

    // This week
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekSessions = allSessions.filter((s) => new Date(s.date) >= weekAgo);
    const weekMinutes = weekSessions.reduce((sum, s) => sum + s.duration, 0);

    // Subject breakdown
    const subjectBreakdown = await StudySession.aggregate([
      { $match: { userId: userObjectId } },
      { $group: { _id: '$subject', totalMinutes: { $sum: '$duration' }, count: { $sum: 1 } } },
      { $sort: { totalMinutes: -1 } },
    ]);

    // Daily heatmap data (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const dailyData = await StudySession.aggregate([
      { $match: { userId: userObjectId, date: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          minutes: { $sum: '$duration' },
          sessions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Streak calculation
    let streak = 0;
    const daySet = new Set(dailyData.map((d) => d._id));
    const checkDate = new Date();
    while (true) {
      const dateStr = checkDate.toISOString().split('T')[0];
      if (daySet.has(dateStr)) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    res.json({
      totalMinutes,
      totalSessions,
      todayMinutes,
      weekMinutes,
      streak,
      avgDaily: totalSessions > 0 ? Math.round(totalMinutes / Math.max(daySet.size, 1)) : 0,
      subjectBreakdown,
      dailyData,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { logSession, getSessions, getStats };
