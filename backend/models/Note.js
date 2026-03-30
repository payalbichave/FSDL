const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
  {
    userId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title:       { type: String, required: true, trim: true },
    subject:     { type: String, required: true },
    description: { type: String, default: '' },
    fileUrl:     { type: String, required: true },
    fileType:    { type: String, enum: ['pdf', 'image', 'text'], default: 'pdf' },
    fileSize:    { type: Number, default: 0 },
    isShared:    { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Note', noteSchema);
