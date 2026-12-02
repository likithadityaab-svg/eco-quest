const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');

router.use(verifyToken);

// GET /api/competitions — list competitions with filters
router.get('/', async (req, res, next) => {
  try {
    const { status, type, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = [];
    const params = [];

    if (status) { where.push('comp.status = ?'); params.push(status); }
    if (type) { where.push('comp.type = ?'); params.push(type); }

    const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM competitions comp ${whereClause}`,
      params
    );

    const [competitions] = await pool.query(
      `SELECT comp.id, comp.name, comp.name AS title, comp.description, comp.type, comp.status,
              comp.start_date, comp.end_date, comp.institution_id,
              COUNT(DISTINCT cp.user_id) AS participant_count,
              MAX(CASE WHEN cp.user_id = ? THEN 1 ELSE 0 END) AS is_joined
       FROM competitions comp
       LEFT JOIN competition_participants cp ON cp.competition_id = comp.id
       ${whereClause}
       GROUP BY comp.id, comp.name, comp.description, comp.type, comp.status, comp.start_date, comp.end_date, comp.institution_id, comp.created_at
       ORDER BY FIELD(comp.status, 'active', 'upcoming', 'completed'), comp.created_at DESC
       LIMIT ? OFFSET ?`,
      [req.user.id, ...params, parseInt(limit), offset]
    );

    return res.json({
      success: true,
      data: {
        competitions,
        pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/competitions/:id — competition details with participant count
router.get('/:id', async (req, res, next) => {
  try {
    const compId = parseInt(req.params.id);

    const [rows] = await pool.query(
      `SELECT comp.*, comp.name AS title,
              COUNT(DISTINCT cp.user_id) AS participant_count,
              MAX(CASE WHEN cp.user_id = ? THEN 1 ELSE 0 END) AS is_joined
       FROM competitions comp
       LEFT JOIN competition_participants cp ON cp.competition_id = comp.id
       WHERE comp.id = ?
       GROUP BY comp.id`,
      [req.user.id, compId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Competition not found.' });
    }

    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
});

// POST /api/competitions — create competition (admin only)
router.post('/', requireRole('institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    const { name, title, description, type = 'individual', start_date, end_date, institution_id } = req.body;
    const compName = name || title;

    if (!compName || !type) {
      return res.status(400).json({ success: false, message: 'name and type are required.' });
    }

    const instId = institution_id || req.user.institution_id;

    const [result] = await pool.query(
      `INSERT INTO competitions (name, description, type, status, start_date, end_date, institution_id, created_by, created_at)
       VALUES (?, ?, ?, 'upcoming', COALESCE(?, CURDATE()), COALESCE(?, DATE_ADD(CURDATE(), INTERVAL 14 DAY)), ?, ?, NOW())`,
      [compName, description || null, type, start_date || null, end_date || null, instId, req.user.id]
    );

    const [rows] = await pool.query('SELECT *, name AS title FROM competitions WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
});

// PUT /api/competitions/:id — update competition
router.put('/:id', requireRole('institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    const compId = parseInt(req.params.id);
    const { name, title, description, type, status, start_date, end_date } = req.body;
    const compName = name !== undefined ? name : title;

    const fields = [];
    const values = [];

    if (compName !== undefined) { fields.push('name = ?'); values.push(compName); }
    if (description !== undefined) { fields.push('description = ?'); values.push(description); }
    if (type !== undefined) { fields.push('type = ?'); values.push(type); }
    if (status !== undefined) { fields.push('status = ?'); values.push(status); }
    if (start_date !== undefined) { fields.push('start_date = ?'); values.push(start_date); }
    if (end_date !== undefined) { fields.push('end_date = ?'); values.push(end_date); }

    if (fields.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update.' });
    }

    values.push(compId);

    await pool.query(`UPDATE competitions SET ${fields.join(', ')} WHERE id = ?`, values);
    const [rows] = await pool.query('SELECT *, name AS title FROM competitions WHERE id = ?', [compId]);

    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
});

// POST /api/competitions/:id/join — add current user as participant
router.post('/:id/join', async (req, res, next) => {
  try {
    const compId = parseInt(req.params.id);
    const userId = req.user.id;
    const { team_name = null } = req.body || {};

    const [compRows] = await pool.query(
      'SELECT id, status FROM competitions WHERE id = ?',
      [compId]
    );
    if (compRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Competition not found.' });
    }

    if (compRows[0].status === 'completed') {
      return res.status(400).json({ success: false, message: 'Competition has already ended.' });
    }

    const [existing] = await pool.query(
      'SELECT id FROM competition_participants WHERE competition_id = ? AND user_id = ?',
      [compId, userId]
    );
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'You have already joined this competition.' });
    }

    await pool.query(
      'INSERT INTO competition_participants (competition_id, user_id, team_name, points_earned) VALUES (?, ?, ?, 0)',
      [compId, userId, team_name]
    );

    return res.json({ success: true, message: 'Successfully joined the competition.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/competitions/:id/leaderboard — participants sorted by points_earned
router.get('/:id/leaderboard', async (req, res, next) => {
  try {
    const compId = parseInt(req.params.id);

    const [rows] = await pool.query(
      `SELECT cp.user_id,
              CASE WHEN u.leaderboard_opt_out = 1 AND u.id != ? THEN 'Anonymous Learner' ELSE u.name END AS name,
              u.avatar_url, u.grade_class, i.name AS institution_name,
              cp.team_name, cp.points_earned,
              RANK() OVER (ORDER BY cp.points_earned DESC) AS rank_position
       FROM competition_participants cp
       JOIN users u ON cp.user_id = u.id
       LEFT JOIN institutions i ON u.institution_id = i.id
       WHERE cp.competition_id = ?
       ORDER BY cp.points_earned DESC`,
      [req.user.id, compId]
    );

    return res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
