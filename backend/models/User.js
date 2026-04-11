const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const DEPARTMENTS = [
  'Computer Engineering',
  'Information Technology',
  'Computer Science and Engineering',
  'Electronics and Telecommunication Engineering',
  'Electrical Engineering',
  'Mechanical Engineering',
];

const userSchema = new mongoose.Schema(
  {
    name:       { type: String, required: true, trim: true },
    email:      { type: String, required: true, unique: true, lowercase: true },
    password:   { type: String, required: true, minlength: 6 },
    department: { type: String, enum: [...DEPARTMENTS, ''], default: '' },
    semester:   { type: Number, min: 1, max: 8, default: 1 },
    programme:  { type: String, default: '' },
    year:       { type: Number, default: 1 },
    rollNo:     { type: String, default: '' },
    avatar:     { type: String, default: '' },
    // Email verification
    isVerified:    { type: Boolean, default: false },
    otp:           { type: String },
    otpExpires:    { type: Date },
    // Password reset
    resetToken:    { type: String },
    resetExpires:  { type: Date },
  },
  { timestamps: true }
);

userSchema.statics.DEPARTMENTS = DEPARTMENTS;

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.matchPassword = async function (entered) {
  return bcrypt.compare(entered, this.password);
};

module.exports = mongoose.model('User', userSchema);
