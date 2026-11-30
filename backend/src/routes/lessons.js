const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');
const { awardPoints } = require('../helpers/points');

router.use(verifyToken);

// GET /api/lessons/categories — distinct categories
router.get('/categories', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT DISTINCT category FROM lessons WHERE is_active = 1 ORDER BY category ASC'
    );
    return res.json({ success: true, data: rows.map(r => r.category) });
  } catch (err) {
    next(err);
  }
});

// GET /api/lessons — list with optional filters, include user progress
router.get('/', async (req, res, next) => {
  try {
    const { category, difficulty, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let where = ['l.is_active = 1'];
    const params = [];

    if (category) { where.push('l.category = ?'); params.push(category); }
    if (difficulty) { where.push('l.difficulty = ?'); params.push(difficulty); }

    const whereClause = 'WHERE ' + where.join(' AND ');

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM lessons l ${whereClause}`, params
    );

    const [lessons] = await pool.query(
      `SELECT l.id, l.title, l.description, l.category, l.difficulty, l.points_reward,
              l.duration_minutes, l.thumbnail_url, l.created_at,
              lp.status AS progress_status, lp.completed_at
       FROM lessons l
       LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.user_id = ?
       ${whereClause}
       ORDER BY l.created_at DESC
       LIMIT ? OFFSET ?`,
      [req.user.id, ...params, parseInt(limit), offset]
    );

    return res.json({
      success: true,
      data: { lessons, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/lessons/:id — single lesson with full content_json
router.get('/:id', async (req, res, next) => {
  try {
    const lessonId = parseInt(req.params.id);

    const [rows] = await pool.query(
      `SELECT l.*, lp.status AS progress_status, lp.started_at, lp.completed_at
       FROM lessons l
       LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.user_id = ?
       WHERE l.id = ? AND l.is_active = 1`,
      [req.user.id, lessonId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Lesson not found.' });
    }

    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
});

// POST /api/lessons/:id/start — create or update lesson_progress to in_progress
router.post('/:id/start', async (req, res, next) => {
  try {
    const lessonId = parseInt(req.params.id);
    const userId = req.user.id;

    const [lesson] = await pool.query('SELECT id FROM lessons WHERE id = ? AND is_active = 1', [lessonId]);
    if (lesson.length === 0) {
      return res.status(404).json({ success: false, message: 'Lesson not found.' });
    }

    const [existing] = await pool.query(
      'SELECT id, status FROM lesson_progress WHERE user_id = ? AND lesson_id = ?',
      [userId, lessonId]
    );

    if (existing.length > 0) {
      if (existing[0].status === 'completed') {
        return res.json({ success: true, message: 'Lesson already completed.', data: existing[0] });
      }
      await pool.query(
        "UPDATE lesson_progress SET status = 'in_progress', started_at = NOW(), updated_at = NOW() WHERE id = ?",
        [existing[0].id]
      );
    } else {
      await pool.query(
        "INSERT INTO lesson_progress (user_id, lesson_id, status, started_at, created_at, updated_at) VALUES (?, ?, 'in_progress', NOW(), NOW(), NOW())",
        [userId, lessonId]
      );
    }

    return res.json({ success: true, message: 'Lesson started.' });
  } catch (err) {
    next(err);
  }
});

// POST /api/lessons/:id/complete — set completed, award points, log activity
router.post('/:id/complete', async (req, res, next) => {
  try {
    const lessonId = parseInt(req.params.id);
    const userId = req.user.id;

    const [lessonRows] = await pool.query(
      'SELECT id, title, points_reward FROM lessons WHERE id = ? AND is_active = 1',
      [lessonId]
    );
    if (lessonRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Lesson not found.' });
    }

    const lesson = lessonRows[0];

    const [existing] = await pool.query(
      'SELECT id, status FROM lesson_progress WHERE user_id = ? AND lesson_id = ?',
      [userId, lessonId]
    );

    if (existing.length > 0 && existing[0].status === 'completed') {
      return res.json({ success: true, message: 'Lesson already completed. No points awarded again.', alreadyCompleted: true });
    }

    if (existing.length > 0) {
      await pool.query(
        "UPDATE lesson_progress SET status = 'completed', completed_at = NOW(), updated_at = NOW() WHERE id = ?",
        [existing[0].id]
      );
    } else {
      await pool.query(
        "INSERT INTO lesson_progress (user_id, lesson_id, status, started_at, completed_at, created_at, updated_at) VALUES (?, ?, 'completed', NOW(), NOW(), NOW(), NOW())",
        [userId, lessonId]
      );
    }

    const updatedUser = await awardPoints(pool, userId, lesson.points_reward, `Completed lesson: ${lesson.title}`, 'lesson_complete');

    return res.json({
      success: true,
      message: `Lesson completed! You earned ${lesson.points_reward} points.`,
      data: {
        points_awarded: lesson.points_reward,
        points_total: updatedUser.points_total,
        level: updatedUser.level,
        level_up: updatedUser.level_up,
        new_badges: updatedUser.new_badges,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
