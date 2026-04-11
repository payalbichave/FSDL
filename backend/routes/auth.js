const express = require('express');
const router = express.Router();
const {
  register, login, getMe, updateProfile, searchUsers,
  getDepartments, verifyOTP, resendOTP, forgotPassword, resetPassword, parseEmail,
} = require('../controllers/authController');
const { verifyToken } = require('../middleware/authMiddleware');
const { validateRegister, validateLogin } = require('../middleware/validate');

// Public
router.get('/departments', getDepartments);
router.post('/register', validateRegister, register);
router.post('/login', validateLogin, login);
router.post('/verify-otp', verifyOTP);
router.post('/resend-otp', resendOTP);
router.post('/parse-email', parseEmail);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Protected
router.get('/me', verifyToken, getMe);
router.put('/profile', verifyToken, updateProfile);
router.get('/users', verifyToken, searchUsers);

module.exports = router;
