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

    let where = ['comp.is_active = 1'];
    const params = [];

    if (status) { where.push('comp.status = ?'); params.push(status); }
    if (type) { where.push('comp.type = ?'); params.push(type); }

    const whereClause = 'WHERE ' + where.join(' AND ');

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM competitions comp ${whereClause}`, params
    );

    const [competitions] = await pool.query(
      `SELECT comp.id, comp.title, comp.description, comp.type, comp.status,
              comp.start_date, comp.end_date, comp.institution_id,
              comp.max_participants, comp.points_reward,
              COUNT(DISTINCT cp.user_id) AS participant_count,
              MAX(CASE WHEN cp.user_id = ? THEN 1 ELSE 0 END) AS is_joined
       FROM competitions comp
       LEFT JOIN competition_participants cp ON cp.competition_id = comp.id
       ${whereClause}
       GROUP BY comp.id
       ORDER BY comp.created_at DESC
       LIMIT ? OFFSET ?`,
      [req.user.id, ...params, parseInt(limit), offset]
    );

    return res.json({
      success: true,
      data: { competitions, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } },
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
      `SELECT comp.*,
              COUNT(DISTINCT cp.user_id) AS participant_count,
              MAX(CASE WHEN cp.user_id = ? THEN 1 ELSE 0 END) AS is_joined
       FROM competitions comp
       LEFT JOIN competition_participants cp ON cp.competition_id = comp.id
       WHERE comp.id = ? AND comp.is_active = 1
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
router.post('/', requireRole('admin', 'super_admin'), async (req, res, next) => {
  try {
    const { title, description, type, start_date, end_date, max_participants, points_reward, institution_id } = req.body;

    if (!title || !type) {
      return res.status(400).json({ success: false, message: 'title and type are required.' });
    }

    const instId = institution_id || req.user.institution_id;

    const [result] = await pool.query(
      `INSERT INTO competitions (title, description, type, status, start_date, end_date,
        max_participants, points_reward, institution_id, created_by, is_active, created_at, updated_at)
       VALUES (?, ?, ?, 'upcoming', ?, ?, ?, ?, ?, ?, 1, NOW(), NOW())`,
      [title, description || null, type, start_date || null, end_date || null,
        max_participants || null, points_reward || 100, instId, req.user.id]
    );

    const [rows] = await pool.query('SELECT * FROM competitions WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
});

// PUT /api/competitions/:id — update competition
router.put('/:id', requireRole('admin', 'super_admin'), async (req, res, next) => {
  try {
    const compId = parseInt(req.params.id);
    const { title, description, type, status, start_date, end_date, max_participants, points_reward } = req.body;

    const fields = [];
    const values = [];

    if (title !== undefined) { fields.push('title = ?'); values.push(title); }
    if (description !== undefined) { fields.push('description = ?'); values.push(description); }
    if (type !== undefined) { fields.push('type = ?'); values.push(type); }
    if (status !== undefined) { fields.push('status = ?'); values.push(status); }
    if (start_date !== undefined) { fields.push('start_date = ?'); values.push(start_date); }
    if (end_date !== undefined) { fields.push('end_date = ?'); values.push(end_date); }
    if (max_participants !== undefined) { fields.push('max_participants = ?'); values.push(max_participants); }
    if (points_reward !== undefined) { fields.push('points_reward = ?'); values.push(points_reward); }

    if (fields.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update.' });
    }

    fields.push('updated_at = NOW()');
    values.push(compId);

    await pool.query(`UPDATE competitions SET ${fields.join(', ')} WHERE id = ?`, values);
    const [rows] = await pool.query('SELECT * FROM competitions WHERE id = ?', [compId]);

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

    const [compRows] = await pool.query(
      "SELECT id, max_participants, status FROM competitions WHERE id = ? AND is_active = 1",
      [compId]
    );
    if (compRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Competition not found.' });
    }

    const comp = compRows[0];
    if (comp.status === 'completed') {
      return res.status(400).json({ success: false, message: 'Competition has already ended.' });
    }

    // Check capacity
    if (comp.max_participants) {
      const [[{ count }]] = await pool.query(
        'SELECT COUNT(*) AS count FROM competition_participants WHERE competition_id = ?', [compId]
      );
      if (count >= comp.max_participants) {
        return res.status(400).json({ success: false, message: 'Competition is full.' });
      }
    }

    // Check already joined
    const [existing] = await pool.query(
      'SELECT id FROM competition_participants WHERE competition_id = ? AND user_id = ?', [compId, userId]
    );
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'You have already joined this competition.' });
    }

    await pool.query(
      'INSERT INTO competition_participants (competition_id, user_id, points_earned, joined_at) VALUES (?, ?, 0, NOW())',
      [compId, userId]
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
      `SELECT cp.user_id, u.name, u.avatar_url, u.grade_class,
              cp.points_earned, cp.joined_at,
              RANK() OVER (ORDER BY cp.points_earned DESC) AS rank_position
       FROM competition_participants cp
       JOIN users u ON cp.user_id = u.id
       WHERE cp.competition_id = ?
       ORDER BY cp.points_earned DESC`,
      [compId]
    );

    return res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
