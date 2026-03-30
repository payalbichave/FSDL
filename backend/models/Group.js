const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema(
  {
    name:    { type: String, required: true },
    creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    notes:   [{ type: mongoose.Schema.Types.ObjectId, ref: 'Note' }],
    messages: [
      {
        sender:    { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        text:      String,
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Group', groupSchema);
