const mongoose = require('mongoose');

const userProgressSchema = new mongoose.Schema(
  {
    userId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    skillPathId: { type: mongoose.Schema.Types.ObjectId, ref: 'SkillPath', required: true },
    completedMilestones: [{ type: mongoose.Schema.Types.ObjectId }],
    currentMilestone:    { type: Number, default: 0 },
    startedAt:   { type: Date, default: Date.now },
    completedAt: { type: Date },
    xpEarned:    { type: Number, default: 0 },
  },
  { timestamps: true }
);

userProgressSchema.index({ userId: 1, skillPathId: 1 }, { unique: true });

module.exports = mongoose.model('UserProgress', userProgressSchema);
