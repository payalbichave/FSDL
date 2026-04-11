const { body, validationResult } = require('express-validator');

// Middleware to check validation results
const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
  }
  next();
};

// ── Auth Validations ─────────────────────────────────────────
const validateRegister = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  // department and semester are optional — auto-detected from FCRIT email
  handleValidation,
];

const validateLogin = [
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidation,
];

// ── Note Validations ─────────────────────────────────────────
const validateNote = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('subject').trim().notEmpty().withMessage('Subject is required'),
  handleValidation,
];

// ── Task Validations ─────────────────────────────────────────
const validateTask = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  handleValidation,
];

// ── Resource Validations ─────────────────────────────────────
const validateResource = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('subject').trim().notEmpty().withMessage('Subject is required'),
  handleValidation,
];

// ── Event Validations ────────────────────────────────────────
const validateEvent = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('date').isISO8601().withMessage('Valid date is required'),
  body('startTime').notEmpty().withMessage('Start time is required'),
  handleValidation,
];

// ── Review Validations ───────────────────────────────────────
const validateReview = [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be 1-5'),
  handleValidation,
];

module.exports = {
  validateRegister, validateLogin, validateNote, validateTask,
  validateResource, validateEvent, validateReview, handleValidation,
};
