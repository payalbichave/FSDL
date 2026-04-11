const mongoose = require('mongoose');

const milestoneSchema = new mongoose.Schema({
  title:       { type: String, required: true },
  description: { type: String, default: '' },
  resources:   [{ type: String }],   // links or descriptions
  order:       { type: Number, required: true },
});

const skillPathSchema = new mongoose.Schema(
  {
    name:           { type: String, required: true, trim: true },
    description:    { type: String, default: '' },
    category:       { type: String, enum: ['technical', 'soft-skill', 'academic'], default: 'technical' },
    icon:           { type: String, default: '' },
    difficulty:     { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
    estimatedHours: { type: Number, default: 0 },
    milestones:     [milestoneSchema],
    tags:           [{ type: String }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('SkillPath', skillPathSchema);
