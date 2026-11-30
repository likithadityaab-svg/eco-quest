const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');

// All routes require authentication
router.use(verifyToken);

// GET /api/users — admin/super_admin only, paginated list with filters
router.get('/', requireRole('admin', 'super_admin'), async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 20);
    const offset = (page - 1) * limit;
    const { role, institution_id } = req.query;

    let where = ['u.is_active = 1'];
    const params = [];

    if (role) { where.push('u.role = ?'); params.push(role); }
    if (institution_id) {
      where.push('u.institution_id = ?');
      params.push(institution_id);
    } else if (req.user.role === 'admin') {
      where.push('u.institution_id = ?');
      params.push(req.user.institution_id);
    }

    const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM users u ${whereClause}`,
      params
    );
    const total = countRows[0].total;

    const [users] = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, u.institution_id, u.grade_class,
              u.points_total, u.level, u.streak_days, u.avatar_url, u.is_active, u.created_at,
              i.name AS institution_name
       FROM users u
       LEFT JOIN institutions i ON u.institution_id = i.id
       ${whereClause}
       ORDER BY u.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return res.json({
      success: true,
      data: { users, pagination: { page, limit, total, pages: Math.ceil(total / limit) } },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/users/:id — get user profile with badges and stats
router.get('/:id', async (req, res, next) => {
  try {
    const userId = parseInt(req.params.id);

    // Students can only view their own profile; teachers/admin can view others
    if (req.user.role === 'student' && req.user.id !== userId) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, u.institution_id, u.grade_class,
              u.points_total, u.level, u.streak_days, u.avatar_url, u.created_at,
              i.name AS institution_name
       FROM users u
       LEFT JOIN institutions i ON u.institution_id = i.id
       WHERE u.id = ? AND u.is_active = 1`,
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const user = rows[0];

    // Badges
    const [badges] = await pool.query(
      `SELECT b.id, b.name, b.description, b.icon_url, b.points_required,
              ub.earned_at
       FROM user_badges ub
       JOIN badges b ON ub.badge_id = b.id
       WHERE ub.user_id = ?
       ORDER BY ub.earned_at DESC`,
      [userId]
    );

    // Stats
    const [[stats]] = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM lesson_progress WHERE user_id = ? AND status = 'completed') AS lessons_completed,
         (SELECT COUNT(*) FROM challenge_submissions WHERE user_id = ? AND status = 'approved') AS challenges_completed,
         (SELECT COUNT(*) FROM quiz_attempts WHERE user_id = ? AND passed = 1) AS quizzes_passed
      `,
      [userId, userId, userId]
    );

    return res.json({ success: true, data: { ...user, badges, stats } });
  } catch (err) {
    next(err);
  }
});

// PUT /api/users/:id — update profile (name, avatar_url, grade_class)
router.put('/:id', async (req, res, next) => {
  try {
    const userId = parseInt(req.params.id);

    // Only self or admin can update
    if (req.user.role === 'student' && req.user.id !== userId) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const { name, avatar_url, grade_class } = req.body;
    const fields = [];
    const values = [];

    if (name !== undefined) { fields.push('name = ?'); values.push(name); }
    if (avatar_url !== undefined) { fields.push('avatar_url = ?'); values.push(avatar_url); }
    if (grade_class !== undefined) { fields.push('grade_class = ?'); values.push(grade_class); }

    if (fields.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update.' });
    }

    fields.push('updated_at = NOW()');
    values.push(userId);

    await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);

    const [rows] = await pool.query(
      'SELECT id, name, email, role, institution_id, grade_class, points_total, level, streak_days, avatar_url FROM users WHERE id = ?',
      [userId]
    );

    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/users/:id — soft delete, admin only
router.delete('/:id', requireRole('admin', 'super_admin'), async (req, res, next) => {
  try {
    const userId = parseInt(req.params.id);
    await pool.query('UPDATE users SET is_active = 0, updated_at = NOW() WHERE id = ?', [userId]);
    return res.json({ success: true, message: 'User deactivated successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
