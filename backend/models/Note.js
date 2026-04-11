const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
  {
    userId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title:       { type: String, required: true, trim: true },
    subject:     { type: String, required: true },
    department:  { type: String, default: '' },
    semester:    { type: Number, min: 1, max: 8 },
    description: { type: String, default: '' },
    fileUrl:     { type: String, required: true },
    fileType:    { type: String, enum: ['pdf', 'image', 'text'], default: 'pdf' },
    fileSize:    { type: Number, default: 0 },
    // extracted text from PDF or text files (populated on upload)
    extractedText: { type: String, default: '' },
    // mark a note as the departmental syllabus
    isSyllabus:   { type: Boolean, default: false },
    isShared:    { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Note', noteSchema);
