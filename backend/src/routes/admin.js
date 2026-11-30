const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');

// Public endpoint for registration institution picker
router.get('/public/institutions', async (req, res, next) => {
  try {
    const [institutions] = await pool.query('SELECT id, name, type, city, state FROM institutions ORDER BY name ASC');
    return res.json({ success: true, data: institutions });
  } catch (err) {
    next(err);
  }
});

router.use(verifyToken);

// GET /api/admin/users
router.get('/users', requireRole('institution_admin', 'super_admin', 'teacher'), async (req, res, next) => {
  try {
    const { role, search, is_active } = req.query;
    let where = ['1=1'];
    const params = [];

    if (req.user.role !== 'super_admin' && req.user.institution_id) {
      where.push('u.institution_id = ?');
      params.push(req.user.institution_id);
    }
    if (role) { where.push('u.role = ?'); params.push(role); }
    if (is_active !== undefined && is_active !== '') { where.push('u.is_active = ?'); params.push(parseInt(is_active)); }
    if (search) {
      where.push('(u.name LIKE ? OR u.email LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const [users] = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, u.grade_class, u.points_total, u.level, u.streak_days,
              u.is_active, u.created_at, i.name AS institution_name
       FROM users u
       LEFT JOIN institutions i ON u.institution_id = i.id
       WHERE ${where.join(' AND ')}
       ORDER BY u.created_at DESC`,
      params
    );

    return res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/users
router.post('/users', requireRole('institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    const { name, email, password = 'password123', role = 'student', grade_class, institution_id } = req.body;
    if (!name || !email) return res.status(400).json({ success: false, message: 'Name and email are required.' });

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) return res.status(409).json({ success: false, message: 'Email already exists.' });

    const hash = await bcrypt.hash(password, 10);
    const instId = req.user.role === 'super_admin' ? (institution_id || null) : req.user.institution_id;

    const [result] = await pool.query(
      'INSERT INTO users (institution_id, name, email, password_hash, role, grade_class) VALUES (?, ?, ?, ?, ?, ?)',
      [instId, name, email, hash, role, grade_class || null]
    );

    return res.status(201).json({ success: true, data: { id: result.insertId, name, email, role } });
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/users/:id/role
router.put('/users/:id/role', requireRole('institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    const { role, is_active } = req.body;
    const updates = [];
    const params = [];
    if (role) { updates.push('role = ?'); params.push(role); }
    if (is_active !== undefined) { updates.push('is_active = ?'); params.push(is_active ? 1 : 0); }
    if (updates.length === 0) return res.status(400).json({ success: false, message: 'Nothing to update.' });

    params.push(parseInt(req.params.id));
    await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);
    return res.json({ success: true, message: 'User updated.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/clubs
router.get('/clubs', async (req, res, next) => {
  try {
    const instId = req.user.institution_id;
    let where = '';
    const params = [];
    if (req.user.role !== 'super_admin' && instId) {
      where = 'WHERE c.institution_id = ?';
      params.push(instId);
    }

    const [clubs] = await pool.query(
      `SELECT c.id, c.name, c.description, c.created_at, i.name AS institution_name,
              u.name AS created_by_name,
              (SELECT COUNT(*) FROM club_members cm WHERE cm.club_id = c.id) AS member_count
       FROM clubs c
       LEFT JOIN institutions i ON c.institution_id = i.id
       LEFT JOIN users u ON c.created_by = u.id
       ${where}
       ORDER BY c.created_at DESC`,
      params
    );

    return res.json({ success: true, data: clubs });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/clubs
router.post('/clubs', requireRole('institution_admin', 'teacher', 'super_admin'), async (req, res, next) => {
  try {
    const { name, description, institution_id } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Club name is required.' });
    const instId = institution_id || req.user.institution_id || 1;
    const [result] = await pool.query(
      'INSERT INTO clubs (institution_id, name, description, created_by) VALUES (?, ?, ?, ?)',
      [instId, name, description || '', req.user.id]
    );
    return res.status(201).json({ success: true, data: { id: result.insertId, name } });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/clubs/:id/members
router.post('/clubs/:id/members', requireRole('institution_admin', 'teacher', 'super_admin'), async (req, res, next) => {
  try {
    const clubId = parseInt(req.params.id);
    const { user_id, role = 'member' } = req.body;
    await pool.query(
      'INSERT IGNORE INTO club_members (club_id, user_id, role) VALUES (?, ?, ?)',
      [clubId, user_id, role]
    );
    return res.status(201).json({ success: true, message: 'Member added to club.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/rewards
router.get('/rewards', requireRole('institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    const [rewards] = await pool.query('SELECT * FROM rewards ORDER BY created_at DESC');
    const [redemptions] = await pool.query(
      `SELECT rr.*, u.name AS user_name, u.email AS user_email, r.name AS reward_name
       FROM reward_redemptions rr
       JOIN users u ON rr.user_id = u.id
       JOIN rewards r ON rr.reward_id = r.id
       ORDER BY rr.redeemed_at DESC LIMIT 50`
    );
    return res.json({ success: true, data: { rewards, redemptions } });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/rewards
router.post('/rewards', requireRole('institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    const { name, description, points_cost, quantity_available = 50, category = 'Merchandise' } = req.body;
    const [result] = await pool.query(
      'INSERT INTO rewards (institution_id, name, description, points_cost, quantity_available, category) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.institution_id || null, name, description || '', parseInt(points_cost), parseInt(quantity_available), category]
    );
    return res.status(201).json({ success: true, data: { id: result.insertId, name } });
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/redemptions/:id
router.put('/redemptions/:id', requireRole('institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    const { status } = req.body;
    await pool.query('UPDATE reward_redemptions SET status = ? WHERE id = ?', [status, parseInt(req.params.id)]);
    return res.json({ success: true, message: `Redemption ${status}.` });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/reports/summary
router.get('/reports/summary', requireRole('institution_admin', 'super_admin', 'teacher'), async (req, res, next) => {
  try {
    const instId = req.user.role === 'super_admin' ? null : req.user.institution_id;
    const instWhere = instId ? 'WHERE u.institution_id = ?' : '';
    const params = instId ? [instId] : [];

    const [studentReport] = await pool.query(
      `SELECT u.id, u.name, u.email, u.grade_class, u.points_total, u.level, u.streak_days,
              (SELECT COUNT(*) FROM lesson_progress lp WHERE lp.user_id = u.id AND lp.status = 'completed') AS lessons_completed,
              (SELECT COUNT(*) FROM challenge_submissions cs WHERE cs.user_id = u.id AND cs.status = 'approved') AS challenges_approved
       FROM users u
       ${instWhere ? instWhere + " AND u.role = 'student'" : "WHERE u.role = 'student'"}
       ORDER BY u.points_total DESC`,
      params
    );

    return res.json({ success: true, data: studentReport });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/institutions (super_admin)
router.get('/institutions', requireRole('super_admin'), async (req, res, next) => {
  try {
    const [institutions] = await pool.query(
      `SELECT i.*,
              (SELECT COUNT(*) FROM users u WHERE u.institution_id = i.id AND u.is_active = 1) AS users_count,
              (SELECT COALESCE(SUM(u.points_total), 0) FROM users u WHERE u.institution_id = i.id) AS total_points
       FROM institutions i ORDER BY i.created_at DESC`
    );
    return res.json({ success: true, data: institutions });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/institutions (super_admin)
router.post('/institutions', requireRole('super_admin'), async (req, res, next) => {
  try {
    const { name, type = 'school', city, state, country = 'India' } = req.body;
    if (!name || !city || !state) return res.status(400).json({ success: false, message: 'Name, city, and state are required.' });

    const [result] = await pool.query(
      'INSERT INTO institutions (name, type, city, state, country) VALUES (?, ?, ?, ?, ?)',
      [name, type, city, state, country]
    );
    return res.status(201).json({ success: true, data: { id: result.insertId, name, type, city, state } });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
