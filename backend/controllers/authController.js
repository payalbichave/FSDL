const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendOTP, sendPasswordReset } = require('../services/emailService');
const { parseFCRITEmail } = require('../services/fcritEmail');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

function generateOTP() {
  return crypto.randomInt(100000, 999999).toString();
}

// GET /api/auth/departments
const getDepartments = (req, res) => {
  res.json(User.DEPARTMENTS);
};

// POST /api/auth/register
const register = async (req, res) => {
  const { name, email, password, department, semester } = req.body;
  try {
    // Parse FCRIT email to auto-detect department and semester
    const parsed = parseFCRITEmail(email);
    if (!parsed.valid) {
      return res.status(400).json({ message: parsed.error });
    }

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already registered' });

    // Auto-detect department from email, semester is always manual
    const finalDept = parsed.department || department;
    const finalSem = parseInt(semester) || 1;

    if (!finalDept && !parsed.isFaculty) {
      return res.status(400).json({ message: 'Department is required' });
    }
    if (!semester && !parsed.isFaculty) {
      return res.status(400).json({ message: 'Semester is required' });
    }

    const otp = generateOTP();
    const user = await User.create({
      name, email, password,
      department: finalDept || '',
      semester: finalSem,
      rollNo: parsed.rollNo || '',
      otp,
      otpExpires: new Date(Date.now() + 10 * 60 * 1000),
    });

    sendOTP(email, otp, name).catch((err) => console.error('[Email] OTP send failed:', err.message));

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      department: user.department,
      semester: user.semester,
      rollNo: user.rollNo,
      isVerified: false,
      autoDetected: !!parsed.department,
      token: generateToken(user._id),
      message: parsed.department
        ? `Registered as ${parsed.department} — auto-detected from your FCRIT email!`
        : 'Account created. Check your email for verification OTP.',
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/verify-otp
const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ message: 'Email and OTP required' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.isVerified) return res.json({ message: 'Already verified' });

    if (user.otp !== otp || !user.otpExpires || user.otpExpires < new Date()) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    user.isVerified = true;
    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

    res.json({ message: 'Email verified successfully!' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/resend-otp
const resendOTP = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.isVerified) return res.json({ message: 'Already verified' });

    const otp = generateOTP();
    user.otp = otp;
    user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    await sendOTP(email, otp, user.name);
    res.json({ message: 'OTP resent to your email' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password)))
      return res.status(401).json({ message: 'Invalid email or password' });

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      department: user.department,
      semester: user.semester,
      isVerified: user.isVerified,
      token: generateToken(user._id),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/forgot-password
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'No account with this email' });

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    await sendPasswordReset(email, resetToken, user.name);
    res.json({ message: 'Password reset link sent to your email' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/reset-password
const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) return res.status(400).json({ message: 'Token and new password required' });
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      resetToken: hashedToken,
      resetExpires: { $gt: new Date() },
    });

    if (!user) return res.status(400).json({ message: 'Invalid or expired reset token' });

    user.password = password;
    user.resetToken = undefined;
    user.resetExpires = undefined;
    await user.save();

    res.json({ message: 'Password reset successful. You can now login.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.json(req.user);
};

// PUT /api/auth/profile
const updateProfile = async (req, res) => {
  try {
    const { name, programme, year, department, semester } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (programme !== undefined) updates.programme = programme;
    if (year !== undefined) updates.year = year;
    if (department !== undefined) updates.department = department;
    if (semester !== undefined) updates.semester = semester;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    ).select('-password -otp -otpExpires -resetToken -resetExpires');
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/auth/users?search=query
const searchUsers = async (req, res) => {
  try {
    const search = req.query.search || '';
    if (!search) return res.json([]);
    const users = await User.find({
      _id: { $ne: req.user._id },
      $or: [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ],
    }).select('name email department semester').limit(10);
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/parse-email — live preview of email parsing
const parseEmail = (req, res) => {
  const { email } = req.body;
  const parsed = parseFCRITEmail(email);
  if (parsed.valid && parsed.department) {
    res.json({
      detected: true,
      department: parsed.department,
      deptCode: parsed.deptCode,
      rollNo: parsed.rollNo,
    });
  } else if (parsed.valid && parsed.isFaculty) {
    res.json({ detected: true, isFaculty: true });
  } else {
    res.json({ detected: false, error: parsed.error });
  }
};

module.exports = {
  register, login, getMe, updateProfile, searchUsers,
  getDepartments, verifyOTP, resendOTP, forgotPassword, resetPassword, parseEmail,
};
