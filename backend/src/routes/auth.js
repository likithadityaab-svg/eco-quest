const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'ecoquest_secret_key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      institution_id: user.institution_id,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

// POST /api/auth/register
router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('name').notEmpty().withMessage('Name is required'),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { email, password, name, role = 'student', institution_id = null, grade_class = null } = req.body;

      const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
      if (existing.length > 0) {
        return res.status(409).json({ success: false, message: 'Email already registered.' });
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const [result] = await pool.query(
        `INSERT INTO users (name, email, password_hash, role, institution_id, grade_class, points_total, level, streak_days, is_active, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, 1, 0, 1, NOW())`,
        [name, email, passwordHash, role, institution_id, grade_class]
      );

      const userId = result.insertId;
      const [rows] = await pool.query(
        'SELECT id, name, email, role, institution_id, grade_class, points_total, level, streak_days, avatar_url, created_at FROM users WHERE id = ?',
        [userId]
      );
      const user = rows[0];
      const token = generateToken(user);

      return res.status(201).json({ success: true, data: { token, user } });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { email, password } = req.body;

      const [rows] = await pool.query(
        'SELECT id, name, email, password_hash, role, institution_id, grade_class, points_total, level, streak_days, avatar_url, is_active, created_at FROM users WHERE email = ?',
        [email]
      );

      if (rows.length === 0) {
        return res.status(401).json({ success: false, message: 'Invalid email or password.' });
      }

      const user = rows[0];

      if (!user.is_active) {
        return res.status(403).json({ success: false, message: 'Account is deactivated. Contact your administrator.' });
      }

      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        return res.status(401).json({ success: false, message: 'Invalid email or password.' });
      }

      // Update last login and streak
      await pool.query('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);

      const { password_hash, ...safeUser } = user;
      const token = generateToken(safeUser);

      return res.json({ success: true, data: { token, user: safeUser } });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/auth/me
router.get('/me', verifyToken, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, role, institution_id, grade_class, points_total, level, streak_days, avatar_url, is_active, created_at FROM users WHERE id = ? AND is_active = 1',
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
