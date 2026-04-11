const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title:       { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    type:        { type: String, enum: ['study-session', 'workshop', 'meetup', 'exam-prep', 'other'], default: 'study-session' },
    subject:     { type: String, default: '' },
    department:  { type: String, default: '' },
    semester:    { type: Number },
    creator:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date:        { type: Date, required: true },
    startTime:   { type: String, required: true },        // "14:00"
    endTime:     { type: String, default: '' },            // "16:00"
    location:    { type: String, default: '' },
    isOnline:    { type: Boolean, default: false },
    meetLink:    { type: String, default: '' },
    maxAttendees: { type: Number, default: 0 },            // 0 = unlimited
    attendees:   [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Event', eventSchema);
