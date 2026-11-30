const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');

router.use(verifyToken);

// GET /api/dashboard/student
router.get('/student', async (req, res, next) => {
  try {
    const userId = req.user.id;
    const instId = req.user.institution_id;

    const [[user]] = await pool.query(
      `SELECT u.id, u.name, u.email, u.points_total, u.level, u.streak_days, u.grade_class, i.name AS institution_name
       FROM users u LEFT JOIN institutions i ON u.institution_id = i.id WHERE u.id = ?`,
      [userId]
    );

    const [[{ completed_lessons }]] = await pool.query(
      "SELECT COUNT(*) AS completed_lessons FROM lesson_progress WHERE user_id = ? AND status = 'completed'",
      [userId]
    );
    const [[{ total_lessons }]] = await pool.query('SELECT COUNT(*) AS total_lessons FROM lessons WHERE is_published = 1');

    const [[{ approved_challenges }]] = await pool.query(
      "SELECT COUNT(*) AS approved_challenges FROM challenge_submissions WHERE user_id = ? AND status = 'approved'",
      [userId]
    );
    const [[{ pending_challenges }]] = await pool.query(
      "SELECT COUNT(*) AS pending_challenges FROM challenge_submissions WHERE user_id = ? AND status = 'pending'",
      [userId]
    );

    const [recentActivity] = await pool.query(
      'SELECT id, action_type, points_earned, description, created_at FROM activity_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 8',
      [userId]
    );

    const [pointsHistory] = await pool.query(
      `SELECT DATE_FORMAT(created_at, '%b %d') AS day, SUM(points_earned) AS points
       FROM activity_logs
       WHERE user_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
       GROUP BY DATE(created_at), DATE_FORMAT(created_at, '%b %d')
       ORDER BY DATE(created_at) ASC`,
      [userId]
    );

    const [categoryProgress] = await pool.query(
      `SELECT l.category,
              COUNT(l.id) AS total,
              SUM(CASE WHEN lp.status = 'completed' THEN 1 ELSE 0 END) AS completed
       FROM lessons l
       LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.user_id = ?
       WHERE l.is_published = 1
       GROUP BY l.category`,
      [userId]
    );

    const [upcomingChallenges] = await pool.query(
      `SELECT c.id, c.title, c.category, c.type, c.difficulty, c.points_reward, c.end_date,
              cs.status AS my_submission_status
       FROM challenges c
       LEFT JOIN challenge_submissions cs ON cs.challenge_id = c.id AND cs.user_id = ?
       WHERE c.is_active = 1 AND (c.institution_id = ? OR c.institution_id IS NULL)
       ORDER BY c.end_date ASC LIMIT 4`,
      [userId, instId || 0]
    );

    const [competitions] = await pool.query(
      `SELECT id, name, type, start_date, end_date, status
       FROM competitions
       WHERE status IN ('active', 'upcoming') AND (institution_id = ? OR institution_id IS NULL)
       ORDER BY start_date ASC LIMIT 3`,
      [instId || 0]
    );

    const [badges] = await pool.query(
      `SELECT b.id, b.name, b.description, ub.earned_at
       FROM user_badges ub JOIN badges b ON ub.badge_id = b.id
       WHERE ub.user_id = ? ORDER BY ub.earned_at DESC`,
      [userId]
    );

    return res.json({
      success: true,
      data: {
        user,
        stats: {
          points_total: user?.points_total || 0,
          level: user?.level || 1,
          streak_days: user?.streak_days || 0,
          completed_lessons,
          total_lessons,
          approved_challenges,
          pending_challenges,
          badges_count: badges.length,
        },
        recent_activity: recentActivity,
        points_history: pointsHistory,
        category_progress: categoryProgress,
        upcoming_challenges: upcomingChallenges,
        competitions,
        badges,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/dashboard/teacher
router.get('/teacher', requireRole('teacher', 'institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    const instId = req.user.institution_id;
    const instFilter = instId ? 'AND u.institution_id = ?' : '';
    const instParams = instId ? [instId] : [];

    const [[{ pending_submissions }]] = await pool.query(
      `SELECT COUNT(*) AS pending_submissions
       FROM challenge_submissions cs
       JOIN users u ON cs.user_id = u.id
       WHERE cs.status = 'pending' ${instFilter}`,
      instParams
    );

    const [[{ total_students }]] = await pool.query(
      `SELECT COUNT(*) AS total_students FROM users u WHERE u.role = 'student' AND u.is_active = 1 ${instFilter}`,
      instParams
    );

    const [[{ challenges_created }]] = await pool.query(
      'SELECT COUNT(*) AS challenges_created FROM challenges WHERE created_by = ? AND is_active = 1',
      [req.user.id]
    );

    const [[{ approved_this_week }]] = await pool.query(
      `SELECT COUNT(*) AS approved_this_week
       FROM challenge_submissions cs
       JOIN users u ON cs.user_id = u.id
       WHERE cs.status = 'approved' AND cs.reviewed_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) ${instFilter}`,
      instParams
    );

    const [submissionStats] = await pool.query(
      `SELECT cs.status, COUNT(*) AS count
       FROM challenge_submissions cs
       JOIN users u ON cs.user_id = u.id
       WHERE 1=1 ${instFilter}
       GROUP BY cs.status`,
      instParams
    );

    const [recentSubmissions] = await pool.query(
      `SELECT cs.id, cs.status, cs.description, cs.photo_url, cs.submitted_at,
              u.name AS student_name, u.grade_class,
              c.title AS challenge_title, c.points_reward
       FROM challenge_submissions cs
       JOIN users u ON cs.user_id = u.id
       JOIN challenges c ON cs.challenge_id = c.id
       WHERE 1=1 ${instFilter}
       ORDER BY FIELD(cs.status, 'pending', 'approved', 'rejected'), cs.submitted_at DESC
       LIMIT 8`,
      instParams
    );

    return res.json({
      success: true,
      data: {
        stats: {
          pending_submissions,
          total_students,
          challenges_created,
          approved_this_week,
        },
        submission_stats: submissionStats,
        recent_submissions: recentSubmissions,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/dashboard/institution
router.get('/institution', requireRole('institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    const instId = req.query.institution_id || req.user.institution_id;
    const instWhere = instId ? 'AND institution_id = ?' : '';
    const instParams = instId ? [instId] : [];

    const [[{ total_students }]] = await pool.query(
      `SELECT COUNT(*) AS total_students FROM users WHERE role = 'student' AND is_active = 1 ${instWhere}`,
      instParams
    );
    const [[{ total_teachers }]] = await pool.query(
      `SELECT COUNT(*) AS total_teachers FROM users WHERE role = 'teacher' AND is_active = 1 ${instWhere}`,
      instParams
    );
    const [[{ total_points }]] = await pool.query(
      `SELECT COALESCE(SUM(points_total), 0) AS total_points FROM users WHERE is_active = 1 ${instWhere}`,
      instParams
    );
    const [[{ lessons_completed }]] = await pool.query(
      `SELECT COUNT(*) AS lessons_completed FROM lesson_progress lp
       JOIN users u ON lp.user_id = u.id
       WHERE lp.status = 'completed' ${instId ? 'AND u.institution_id = ?' : ''}`,
      instParams
    );
    const [[{ challenges_approved }]] = await pool.query(
      `SELECT COUNT(*) AS challenges_approved FROM challenge_submissions cs
       JOIN users u ON cs.user_id = u.id
       WHERE cs.status = 'approved' ${instId ? 'AND u.institution_id = ?' : ''}`,
      instParams
    );
    const [[{ active_competitions }]] = await pool.query(
      `SELECT COUNT(*) AS active_competitions FROM competitions WHERE status = 'active' ${instId ? 'AND (institution_id = ? OR institution_id IS NULL)' : ''}`,
      instParams
    );

    const [topStudents] = await pool.query(
      `SELECT id, name, grade_class, points_total, level, streak_days
       FROM users
       WHERE role = 'student' AND is_active = 1 ${instWhere}
       ORDER BY points_total DESC LIMIT 10`,
      instParams
    );

    const [activityTrend] = await pool.query(
      `SELECT DATE_FORMAT(al.created_at, '%b %d') AS day, COUNT(*) AS actions, COALESCE(SUM(al.points_earned), 0) AS points
       FROM activity_logs al
       JOIN users u ON al.user_id = u.id
       WHERE al.created_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY) ${instId ? 'AND u.institution_id = ?' : ''}
       GROUP BY DATE(al.created_at), DATE_FORMAT(al.created_at, '%b %d')
       ORDER BY DATE(al.created_at) ASC`,
      instParams
    );

    const [lessonCategories] = await pool.query(
      `SELECT l.category, COUNT(lp.id) AS completions
       FROM lessons l
       LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.status = 'completed'
       GROUP BY l.category`
    );

    return res.json({
      success: true,
      data: {
        stats: {
          total_students,
          total_teachers,
          total_points,
          lessons_completed,
          challenges_approved,
          active_competitions,
        },
        top_students: topStudents,
        activity_trend: activityTrend,
        lesson_categories: lessonCategories,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/dashboard/super-admin
router.get('/super-admin', requireRole('super_admin'), async (req, res, next) => {
  try {
    const [[{ total_institutions }]] = await pool.query('SELECT COUNT(*) AS total_institutions FROM institutions');
    const [[{ total_users }]] = await pool.query('SELECT COUNT(*) AS total_users FROM users WHERE is_active = 1');
    const [[{ total_points }]] = await pool.query('SELECT COALESCE(SUM(points_total), 0) AS total_points FROM users');
    const [[{ total_challenges_approved }]] = await pool.query(
      "SELECT COUNT(*) AS total_challenges_approved FROM challenge_submissions WHERE status = 'approved'"
    );

    const [institutionStats] = await pool.query(
      `SELECT i.id, i.name, i.type, i.city,
              COUNT(u.id) AS users_count,
              COALESCE(SUM(u.points_total), 0) AS total_points
       FROM institutions i
       LEFT JOIN users u ON u.institution_id = i.id AND u.is_active = 1
       GROUP BY i.id, i.name, i.type, i.city
       ORDER BY total_points DESC`
    );

    const [platformTrend] = await pool.query(
      `SELECT DATE_FORMAT(created_at, '%b %d') AS day, COUNT(*) AS actions, COALESCE(SUM(points_earned), 0) AS points
       FROM activity_logs
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
       GROUP BY DATE(created_at), DATE_FORMAT(created_at, '%b %d')
       ORDER BY DATE(created_at) ASC`
    );

    return res.json({
      success: true,
      data: {
        stats: {
          total_institutions,
          total_users,
          total_points,
          total_challenges_approved,
        },
        institution_stats: institutionStats,
        platform_trend: platformTrend,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/dashboard/teacher/classes — list teacher's assigned classes with join codes
router.get('/teacher/classes', requireRole('teacher', 'institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    let where = '';
    const params = [];
    if (req.user.role === 'teacher') {
      where = 'WHERE c.teacher_id = ?';
      params.push(req.user.id);
    } else if (req.user.role === 'institution_admin' && req.user.institution_id) {
      where = 'WHERE c.institution_id = ?';
      params.push(req.user.institution_id);
    }

    const [classes] = await pool.query(
      `SELECT c.id, c.name, c.join_code, c.institution_id, c.teacher_id, c.created_at,
              COUNT(u.id) AS student_count
       FROM classes c
       LEFT JOIN users u ON u.class_id = c.id AND u.role = 'student' AND u.is_active = 1
       ${where}
       GROUP BY c.id, c.name, c.join_code, c.institution_id, c.teacher_id, c.created_at
       ORDER BY c.name ASC`,
      params
    );

    return res.json({ success: true, data: classes });
  } catch (err) {
    next(err);
  }
});

// POST /api/dashboard/teacher/classes/:id/regenerate-code — regenerate join code
router.post('/teacher/classes/:id/regenerate-code', requireRole('teacher', 'institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    const classId = parseInt(req.params.id);
    const [rows] = await pool.query('SELECT id, teacher_id, institution_id FROM classes WHERE id = ?', [classId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Class not found.' });
    }
    const cls = rows[0];
    if (req.user.role === 'teacher' && cls.teacher_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let newCode = 'ECO';
    for (let i = 0; i < 4; i += 1) {
      newCode += chars[Math.floor(Math.random() * chars.length)];
    }

    await pool.query('UPDATE classes SET join_code = ? WHERE id = ?', [newCode, classId]);
    return res.json({ success: true, data: { id: classId, join_code: newCode } });
  } catch (err) {
    next(err);
  }
});

// GET /api/dashboard/teacher/challenges — teacher's challenges with submission counts
router.get('/teacher/challenges', requireRole('teacher', 'institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    const [challenges] = await pool.query(
      `SELECT c.id, c.title, c.category, c.difficulty, c.type, c.repeat_rule, c.points_reward, c.start_date, c.end_date, c.is_active,
              COUNT(cs.id) AS submitted_count,
              SUM(CASE WHEN cs.status = 'approved' THEN 1 ELSE 0 END) AS approved_count,
              SUM(CASE WHEN cs.status = 'pending' THEN 1 ELSE 0 END) AS pending_count
       FROM challenges c
       LEFT JOIN challenge_submissions cs ON cs.challenge_id = c.id
       WHERE c.created_by = ?
       GROUP BY c.id
       ORDER BY c.created_at DESC`,
      [req.user.id]
    );
    return res.json({ success: true, data: challenges });
  } catch (err) {
    next(err);
  }
});

// GET /api/dashboard/teacher/class-progress — student progress table for teacher's classes
router.get('/teacher/class-progress', requireRole('teacher', 'institution_admin', 'super_admin'), async (req, res, next) => {
  try {
    const { search = '', class_id } = req.query;
    let where = ["u.role = 'student'", 'u.is_active = 1'];
    const params = [];

    if (req.user.role === 'teacher') {
      where.push('u.class_id IN (SELECT id FROM classes WHERE teacher_id = ?)');
      params.push(req.user.id);
    } else if (req.user.role === 'institution_admin' && req.user.institution_id) {
      where.push('u.institution_id = ?');
      params.push(req.user.institution_id);
    }
    if (class_id) {
      where.push('u.class_id = ?');
      params.push(parseInt(class_id));
    }
    if (search.trim()) {
      where.push('u.name LIKE ?');
      params.push(`%${search.trim()}%`);
    }

    const [students] = await pool.query(
      `SELECT u.id, u.name, u.grade_class, u.points_total, u.level, u.streak_days, u.last_active,
              (SELECT COUNT(*) FROM lesson_progress lp WHERE lp.user_id = u.id AND lp.status = 'completed') AS lessons_completed,
              (SELECT COUNT(*) FROM quiz_attempts qa WHERE qa.user_id = u.id AND qa.passed = 1) AS quizzes_passed,
              (SELECT COALESCE(ROUND(AVG(qa.score), 1), 0) FROM quiz_attempts qa WHERE qa.user_id = u.id AND qa.status = 'completed') AS avg_quiz_score,
              (SELECT COUNT(*) FROM challenge_submissions cs WHERE cs.user_id = u.id AND cs.status = 'approved') AS challenges_approved
       FROM users u
       WHERE ${where.join(' AND ')}
       ORDER BY u.points_total DESC`,
      params
    );

    return res.json({ success: true, data: students });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
