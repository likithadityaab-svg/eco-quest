const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');
const { upload } = require('../middleware/upload');
const { awardPoints } = require('../helpers/points');

router.use(verifyToken);

function computeFileHash(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

// GET /api/challenges — list challenges with filters, include user submission status
router.get('/', async (req, res, next) => {
  try {
    const { type, category, difficulty, institution_id, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const userId = req.user.id;

    let where = ['c.is_active = 1'];
    const params = [];

    if (type) { where.push('c.type = ?'); params.push(type); }
    if (category) { where.push('c.category = ?'); params.push(category); }
    if (difficulty) { where.push('c.difficulty = ?'); params.push(difficulty); }

    const instId = institution_id || req.user.institution_id;
    if (instId) { where.push('(c.institution_id = ? OR c.institution_id IS NULL)'); params.push(instId); }
    if (req.user.role === 'student' && req.user.class_id) {
      where.push('(c.class_id = ? OR c.class_id IS NULL)');
      params.push(req.user.class_id);
    }

    const whereClause = 'WHERE ' + where.join(' AND ');

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM challenges c ${whereClause}`, params
    );

    const [challenges] = await pool.query(
      `SELECT c.id, c.title, c.description, c.category, c.difficulty, c.type, c.points_reward,
              c.start_date, c.end_date, c.requires_photo, c.is_active, c.institution_id,
              u.name AS created_by_name,
              cs.status AS my_submission_status
       FROM challenges c
       LEFT JOIN users u ON c.created_by = u.id
       LEFT JOIN challenge_submissions cs ON cs.challenge_id = c.id AND cs.user_id = ?
       ${whereClause}
       ORDER BY c.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, ...params, parseInt(limit), offset]
    );

    return res.json({
      success: true,
      data: { challenges, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/challenges/:id — single challenge
router.get('/:id', async (req, res, next) => {
  try {
    const challengeId = parseInt(req.params.id);

    const [rows] = await pool.query(
      `SELECT c.*, u.name AS created_by_name
       FROM challenges c
       LEFT JOIN users u ON c.created_by = u.id
       WHERE c.id = ? AND c.is_active = 1`,
      [challengeId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Challenge not found.' });
    }

    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
});

// POST /api/challenges — create challenge (teacher/admin only)
router.post('/', requireRole('teacher', 'institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    const {
      title,
      description,
      category = 'General',
      difficulty = 'easy',
      type = 'daily',
      points_reward = 50,
      start_date,
      end_date,
      requires_photo = 1,
      institution_id,
    } = req.body;

    if (!title || !description || !type) {
      return res.status(400).json({ success: false, message: 'title, description, and type are required.' });
    }

    const instId = institution_id || req.user.institution_id;

    const [result] = await pool.query(
      `INSERT INTO challenges (created_by, institution_id, title, description, category, difficulty, type, points_reward, start_date, end_date, requires_photo, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, CURDATE()), COALESCE(?, DATE_ADD(CURDATE(), INTERVAL 7 DAY)), ?, 1, NOW())`,
      [req.user.id, instId, title, description, category, difficulty, type, points_reward, start_date || null, end_date || null, requires_photo ? 1 : 0]
    );

    const [rows] = await pool.query('SELECT * FROM challenges WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
});

// PUT /api/challenges/:id — update challenge
router.put('/:id', requireRole('teacher', 'institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    const challengeId = parseInt(req.params.id);
    const { title, description, category, difficulty, type, points_reward, start_date, end_date, is_active } = req.body;

    const fields = [];
    const values = [];

    if (title !== undefined) { fields.push('title = ?'); values.push(title); }
    if (description !== undefined) { fields.push('description = ?'); values.push(description); }
    if (category !== undefined) { fields.push('category = ?'); values.push(category); }
    if (difficulty !== undefined) { fields.push('difficulty = ?'); values.push(difficulty); }
    if (type !== undefined) { fields.push('type = ?'); values.push(type); }
    if (points_reward !== undefined) { fields.push('points_reward = ?'); values.push(points_reward); }
    if (start_date !== undefined) { fields.push('start_date = ?'); values.push(start_date); }
    if (end_date !== undefined) { fields.push('end_date = ?'); values.push(end_date); }
    if (is_active !== undefined) { fields.push('is_active = ?'); values.push(is_active ? 1 : 0); }

    if (fields.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update.' });
    }

    values.push(challengeId);

    await pool.query(`UPDATE challenges SET ${fields.join(', ')} WHERE id = ?`, values);
    const [rows] = await pool.query('SELECT * FROM challenges WHERE id = ?', [challengeId]);

    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/challenges/:id — deactivate challenge
router.delete('/:id', requireRole('teacher', 'institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    const challengeId = parseInt(req.params.id);
    await pool.query('UPDATE challenges SET is_active = 0 WHERE id = ?', [challengeId]);
    return res.json({ success: true, message: 'Challenge deactivated.' });
  } catch (err) {
    next(err);
  }
});

// POST /api/challenges/:id/submit — upload photo + description, enforce repeat_rule & duplicate hash
router.post('/:id/submit', upload.single('photo'), async (req, res, next) => {
  try {
    const challengeId = parseInt(req.params.id);
    const userId = req.user.id;
    const { description } = req.body;

    const [challenges] = await pool.query(
      'SELECT id, title, repeat_rule, requires_photo, end_date FROM challenges WHERE id = ? AND is_active = 1',
      [challengeId]
    );
    if (challenges.length === 0) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(404).json({ success: false, message: 'Challenge not found or not active.' });
    }
    const challenge = challenges[0];

    if (challenge.requires_photo && !req.file) {
      return res.status(400).json({ success: false, message: 'A proof photo is required for this challenge.' });
    }

    // Enforce repeat_rule
    let repeatSql = "SELECT id, status FROM challenge_submissions WHERE user_id = ? AND challenge_id = ? AND status IN ('pending', 'approved')";
    if (challenge.repeat_rule === 'daily') {
      repeatSql += ' AND DATE(submitted_at) = CURDATE()';
    } else if (challenge.repeat_rule === 'weekly') {
      repeatSql += ' AND submitted_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)';
    } else if (challenge.repeat_rule === 'monthly') {
      repeatSql += ' AND submitted_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)';
    }

    const [existing] = await pool.query(repeatSql, [userId, challengeId]);
    if (existing.length > 0) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(409).json({
        success: false,
        message: `You already have a ${existing[0].status} submission for this challenge in the current ${challenge.repeat_rule} period.`,
      });
    }

    // Anti-cheating: reject exact duplicate proof image for the same challenge
    let photoHash = null;
    if (req.file) {
      photoHash = await computeFileHash(req.file.path);
      const [dupPhoto] = await pool.query(
        'SELECT id FROM challenge_submissions WHERE challenge_id = ? AND photo_hash = ?',
        [challengeId, photoHash]
      );
      if (dupPhoto.length > 0) {
        fs.unlink(req.file.path, () => {});
        return res.status(409).json({
          success: false,
          message: 'This photo has already been submitted for this challenge. Please upload an original photo.',
        });
      }
    }

    const storedFilename = req.file ? req.file.filename : null;

    const [result] = await pool.query(
      `INSERT INTO challenge_submissions (user_id, challenge_id, description, photo_url, photo_hash, status, submitted_at)
       VALUES (?, ?, ?, ?, ?, 'pending', NOW())`,
      [userId, challengeId, description || null, storedFilename, photoHash]
    );

    if (storedFilename) {
      const protectedUrl = `/api/challenges/submissions/${result.insertId}/photo`;
      await pool.query('UPDATE challenge_submissions SET photo_url = ? WHERE id = ?', [protectedUrl, result.insertId]);
    }

    const [rows] = await pool.query('SELECT * FROM challenge_submissions WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, data: rows[0], message: 'Submission received. Awaiting review.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/challenges/submissions/:id/photo — protected proof photo endpoint
router.get('/submissions/:id/photo', async (req, res, next) => {
  try {
    const submissionId = parseInt(req.params.id);
    const [rows] = await pool.query(
      `SELECT cs.id, cs.user_id, cs.photo_url, u.institution_id, u.class_id
       FROM challenge_submissions cs
       JOIN users u ON cs.user_id = u.id
       WHERE cs.id = ?`,
      [submissionId]
    );

    if (rows.length === 0 || !rows[0].photo_url) {
      return res.status(404).json({ success: false, message: 'Photo not found.' });
    }

    const sub = rows[0];
    const isOwner = req.user.id === sub.user_id;
    const isSuperAdmin = req.user.role === 'super_admin';
    const isStaffInInst =
      ['teacher', 'institution_admin'].includes(req.user.role) &&
      req.user.institution_id === sub.institution_id;

    if (!isOwner && !isSuperAdmin && !isStaffInInst) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const filename = path.basename(sub.photo_url);
    const filePath = path.join(__dirname, '..', '..', 'uploads', filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'Photo file missing.' });
    }

    return res.sendFile(filePath);
  } catch (err) {
    next(err);
  }
});

// GET /api/challenges/submissions/pending — teacher/admin view of pending submissions
router.get('/submissions/pending', requireRole('teacher', 'institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let where = ["cs.status = 'pending'"];
    const params = [];

    if (req.user.role !== 'super_admin') {
      where.push('c.institution_id = ?');
      params.push(req.user.institution_id);
    }

    const whereClause = 'WHERE ' + where.join(' AND ');

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM challenge_submissions cs JOIN challenges c ON cs.challenge_id = c.id ${whereClause}`,
      params
    );

    const [submissions] = await pool.query(
      `SELECT cs.*, u.name AS student_name, u.email AS student_email, u.grade_class,
              c.title AS challenge_title, c.points_reward
       FROM challenge_submissions cs
       JOIN users u ON cs.user_id = u.id
       JOIN challenges c ON cs.challenge_id = c.id
       ${whereClause}
       ORDER BY cs.submitted_at ASC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    return res.json({
      success: true,
      data: { submissions, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/challenges/submissions/all — all submissions with filters
router.get('/submissions/all', requireRole('teacher', 'institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    const { status, challenge_id, user_id, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let where = [];
    const params = [];

    if (status) { where.push('cs.status = ?'); params.push(status); }
    if (challenge_id) { where.push('cs.challenge_id = ?'); params.push(challenge_id); }
    if (user_id) { where.push('cs.user_id = ?'); params.push(user_id); }
    if (req.user.role !== 'super_admin') {
      where.push('c.institution_id = ?');
      params.push(req.user.institution_id);
    }

    const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM challenge_submissions cs JOIN challenges c ON cs.challenge_id = c.id ${whereClause}`,
      params
    );

    const [submissions] = await pool.query(
      `SELECT cs.*, u.name AS student_name, u.grade_class,
              c.title AS challenge_title, c.points_reward,
              r.name AS reviewer_name
       FROM challenge_submissions cs
       JOIN users u ON cs.user_id = u.id
       JOIN challenges c ON cs.challenge_id = c.id
       LEFT JOIN users r ON cs.reviewed_by = r.id
       ${whereClause}
       ORDER BY cs.submitted_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    return res.json({
      success: true,
      data: { submissions, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } },
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/challenges/submissions/:id/review — approve/reject
router.put('/submissions/:id/review', requireRole('teacher', 'institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    const submissionId = parseInt(req.params.id);
    const { status, feedback, review_note } = req.body; // status: 'approved' | 'rejected'
    const note = review_note ?? feedback ?? null;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: "Status must be 'approved' or 'rejected'." });
    }
    if (status === 'rejected' && (!note || !String(note).trim())) {
      return res.status(400).json({ success: false, message: 'A review comment is required when rejecting a submission.' });
    }

    const [subRows] = await pool.query(
      `SELECT cs.*, c.points_reward, c.title AS challenge_title
       FROM challenge_submissions cs
       JOIN challenges c ON cs.challenge_id = c.id
       WHERE cs.id = ?`,
      [submissionId]
    );
    if (subRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }

    const submission = subRows[0];
    if (submission.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Submission has already been reviewed.' });
    }

    const awarded = status === 'approved' ? submission.points_reward : 0;
    await pool.query(
      `UPDATE challenge_submissions
       SET status = ?, review_note = ?, reviewed_by = ?, reviewed_at = NOW(), points_awarded = ?
       WHERE id = ?`,
      [status, note, req.user.id, awarded, submissionId]
    );

    let pointsData = null;
    if (status === 'approved') {
      pointsData = await awardPoints(
        pool,
        submission.user_id,
        submission.points_reward,
        `Challenge approved: ${submission.challenge_title}`,
        'challenge_complete',
        `challenge_approved:${submission.id}`
      );

      // Create notification for the student
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, type, created_at)
         VALUES (?, 'Challenge Approved!', ?, 'challenge_approved', NOW())`,
        [submission.user_id, `Your submission for "${submission.challenge_title}" was approved! You earned ${submission.points_reward} points.`]
      );
    } else {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, type, created_at)
         VALUES (?, 'Challenge Submission Update', ?, 'challenge_rejected', NOW())`,
        [submission.user_id, `Your submission for "${submission.challenge_title}" was not approved. Feedback: ${feedback || 'No feedback provided.'}`]
      );
    }

    return res.json({
      success: true,
      message: `Submission ${status}.`,
      data: { submission_id: submissionId, status, ...(pointsData && { points_data: pointsData }) },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
