const mongoose = require('mongoose');

const studySessionSchema = new mongoose.Schema(
  {
    userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    subject:  { type: String, default: 'General' },
    duration: { type: Number, required: true },          // in minutes
    type:     { type: String, enum: ['pomodoro', 'free'], default: 'pomodoro' },
    date:     { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('StudySession', studySessionSchema);
