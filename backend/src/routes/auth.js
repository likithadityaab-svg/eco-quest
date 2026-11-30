const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'ecoquest_secret_key';
const ACCESS_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '15m';
const REFRESH_TTL_DAYS = 7;

function generateAccessToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      institution_id: user.institution_id,
      class_id: user.class_id || null,
    },
    JWT_SECRET,
    { expiresIn: ACCESS_EXPIRES_IN }
  );
}

function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

async function issueRefreshToken(userId) {
  const rawToken = crypto.randomBytes(48).toString('hex');
  const tokenHash = hashToken(rawToken);
  await pool.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? DAY))`,
    [userId, tokenHash, REFRESH_TTL_DAYS]
  );
  return rawToken;
}

const USER_SELECT_FIELDS =
  'id, name, email, role, institution_id, class_id, grade_class, points_total, level, streak_days, longest_streak, leaderboard_opt_out, avatar_url, is_active, created_at';

// POST /api/auth/register (students only, requires valid class join_code)
router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('join_code').trim().notEmpty().withMessage('Class join code is required'),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: errors.array()[0].msg, errors: errors.array() });
      }

      const { email, password, name, role, join_code } = req.body;

      if (role && role !== 'student') {
        return res.status(403).json({
          success: false,
          message: 'Self-registration is restricted to students. Teachers are created by an administrator.',
        });
      }

      const [classRows] = await pool.query(
        'SELECT id, institution_id, name FROM classes WHERE join_code = ?',
        [join_code.trim().toUpperCase()]
      );
      if (classRows.length === 0) {
        return res.status(400).json({ success: false, message: 'Invalid class join code.' });
      }
      const targetClass = classRows[0];

      const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
      if (existing.length > 0) {
        return res.status(409).json({ success: false, message: 'Email already registered.' });
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const [result] = await pool.query(
        `INSERT INTO users (name, email, password_hash, role, institution_id, class_id, grade_class, points_total, level, streak_days, longest_streak, is_active, created_at)
         VALUES (?, ?, ?, 'student', ?, ?, ?, 0, 1, 0, 0, 1, NOW())`,
        [name.trim(), email, passwordHash, targetClass.institution_id, targetClass.id, targetClass.name]
      );

      const userId = result.insertId;
      const [rows] = await pool.query(`SELECT ${USER_SELECT_FIELDS} FROM users WHERE id = ?`, [userId]);
      const user = rows[0];
      const token = generateAccessToken(user);
      const refresh_token = await issueRefreshToken(user.id);

      return res.status(201).json({
        success: true,
        data: { token, access_token: token, refresh_token, user },
      });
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
        return res.status(400).json({ success: false, message: errors.array()[0].msg, errors: errors.array() });
      }

      const { email, password } = req.body;

      const [rows] = await pool.query(
        `SELECT ${USER_SELECT_FIELDS}, password_hash FROM users WHERE email = ?`,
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

      await pool.query('UPDATE users SET last_active = NOW() WHERE id = ?', [user.id]);

      const { password_hash, ...safeUser } = user;
      const token = generateAccessToken(safeUser);
      const refresh_token = await issueRefreshToken(safeUser.id);

      return res.json({
        success: true,
        data: { token, access_token: token, refresh_token, user: safeUser },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/auth/refresh
router.post('/refresh', async (req, res, next) => {
  try {
    const { refresh_token } = req.body;
    if (!refresh_token) {
      return res.status(400).json({ success: false, message: 'refresh_token is required.' });
    }

    const tokenHash = hashToken(refresh_token);
    const [rtRows] = await pool.query(
      `SELECT rt.id, rt.user_id, u.email, u.role, u.institution_id, u.class_id, u.is_active
       FROM refresh_tokens rt
       JOIN users u ON rt.user_id = u.id
       WHERE rt.token_hash = ? AND rt.revoked = 0 AND rt.expires_at > NOW()`,
      [tokenHash]
    );

    if (rtRows.length === 0 || !rtRows[0].is_active) {
      return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
    }

    const row = rtRows[0];
    const token = generateAccessToken({
      id: row.user_id,
      email: row.email,
      role: row.role,
      institution_id: row.institution_id,
      class_id: row.class_id,
    });

    return res.json({ success: true, data: { token, access_token: token } });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', async (req, res, next) => {
  try {
    const { refresh_token } = req.body || {};
    if (refresh_token) {
      await pool.query('UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ?', [hashToken(refresh_token)]);
    }
    return res.json({ success: true, message: 'Logged out.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', verifyToken, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT ${USER_SELECT_FIELDS} FROM users WHERE id = ? AND is_active = 1`,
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

// PUT /api/auth/me — update limited profile fields (name, avatar_url, leaderboard_opt_out)
router.put('/me', verifyToken, async (req, res, next) => {
  try {
    const { name, avatar_url, leaderboard_opt_out } = req.body;
    const fields = [];
    const values = [];

    if (name !== undefined && name.trim()) { fields.push('name = ?'); values.push(name.trim()); }
    if (avatar_url !== undefined) { fields.push('avatar_url = ?'); values.push(avatar_url); }
    if (leaderboard_opt_out !== undefined) { fields.push('leaderboard_opt_out = ?'); values.push(leaderboard_opt_out ? 1 : 0); }

    if (fields.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update.' });
    }

    values.push(req.user.id);
    await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);

    const [rows] = await pool.query(`SELECT ${USER_SELECT_FIELDS} FROM users WHERE id = ?`, [req.user.id]);
    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
