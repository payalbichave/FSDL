const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  userId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating:  { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, default: '' },
}, { timestamps: true });

const resourceSchema = new mongoose.Schema(
  {
    title:       { type: String, required: true, trim: true },
    author:      { type: String, default: '' },
    type:        { type: String, enum: ['book', 'article', 'video', 'paper', 'ebook', 'journal'], default: 'book' },
    subject:     { type: String, required: true },
    description: { type: String, default: '' },
    url:         { type: String, default: '' },
    isbn:        { type: String, default: '' },
    tags:        [{ type: String }],
    // FCRIT Library specific
    isFCRIT:     { type: Boolean, default: false },
    shelfLocation: { type: String, default: '' },
    available:   { type: Boolean, default: true },
    // Community
    uploadedBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviews:     [reviewSchema],
    avgRating:   { type: Number, default: 0 },
    totalRatings:{ type: Number, default: 0 },
  },
  { timestamps: true }
);

resourceSchema.index({ title: 'text', author: 'text', description: 'text', tags: 'text' });

module.exports = mongoose.model('Resource', resourceSchema);
