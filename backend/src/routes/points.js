const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);

// GET /api/points/leaderboard — supports scope (class|school|schools), timeframe (week|month|all), opt-out & pinned my_rank
router.get('/leaderboard', async (req, res, next) => {
  try {
    const {
      institution_id,
      grade_class,
      scope = 'school',
      timeframe = 'all',
      limit = 50,
    } = req.query;
    const maxLimit = Math.min(50, Math.max(1, parseInt(limit) || 50));

    if (scope === 'schools') {
      const dateFilter =
        timeframe === 'week'
          ? 'AND al.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)'
          : timeframe === 'month'
          ? 'AND al.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)'
          : '';

      const [schools] =
        timeframe === 'all'
          ? await pool.query(
              `SELECT i.id, i.name, i.type, i.city,
                      COUNT(u.id) AS active_students,
                      COALESCE(SUM(u.points_total), 0) AS total_points,
                      ROUND(COALESCE(SUM(u.points_total), 0) / NULLIF(COUNT(u.id), 0), 1) AS avg_points,
                      RANK() OVER (ORDER BY COALESCE(SUM(u.points_total), 0) / NULLIF(COUNT(u.id), 0) DESC) AS rank_position
               FROM institutions i
               LEFT JOIN users u ON u.institution_id = i.id AND u.role = 'student' AND u.is_active = 1
               GROUP BY i.id, i.name, i.type, i.city
               ORDER BY avg_points DESC
               LIMIT ?`,
              [maxLimit]
            )
          : await pool.query(
              `SELECT i.id, i.name, i.type, i.city,
                      COUNT(DISTINCT u.id) AS active_students,
                      COALESCE(SUM(al.points_earned), 0) AS total_points,
                      ROUND(COALESCE(SUM(al.points_earned), 0) / NULLIF(COUNT(DISTINCT u.id), 0), 1) AS avg_points,
                      RANK() OVER (ORDER BY COALESCE(SUM(al.points_earned), 0) / NULLIF(COUNT(DISTINCT u.id), 0) DESC) AS rank_position
               FROM institutions i
               LEFT JOIN users u ON u.institution_id = i.id AND u.role = 'student' AND u.is_active = 1
               LEFT JOIN activity_logs al ON al.user_id = u.id ${dateFilter}
               GROUP BY i.id, i.name, i.type, i.city
               ORDER BY avg_points DESC
               LIMIT ?`,
              [maxLimit]
            );

      return res.json({ success: true, data: schools });
    }

    let where = ['u.is_active = 1'];
    const params = [];

    if (scope === 'class' && req.user.class_id) {
      where.push('u.class_id = ?');
      params.push(req.user.class_id);
    } else {
      const instId = institution_id || req.user.institution_id;
      if (instId) {
        where.push('u.institution_id = ?');
        params.push(instId);
      }
    }
    if (grade_class) {
      where.push('u.grade_class = ?');
      params.push(grade_class);
    }

    const whereClause = 'WHERE ' + where.join(' AND ');

    let rankedRows;
    if (timeframe === 'week' || timeframe === 'month') {
      const days = timeframe === 'week' ? 7 : 30;
      const [rows] = await pool.query(
        `SELECT u.id, u.name, u.avatar_url, u.grade_class, u.level, u.streak_days, u.leaderboard_opt_out,
                i.name AS institution_name,
                COALESCE(SUM(CASE WHEN al.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY) THEN al.points_earned ELSE 0 END), 0) AS points_total,
                RANK() OVER (ORDER BY COALESCE(SUM(CASE WHEN al.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY) THEN al.points_earned ELSE 0 END), 0) DESC) AS rank_position
         FROM users u
         LEFT JOIN institutions i ON u.institution_id = i.id
         LEFT JOIN activity_logs al ON al.user_id = u.id
         ${whereClause}
         GROUP BY u.id, u.name, u.avatar_url, u.grade_class, u.level, u.streak_days, u.leaderboard_opt_out, i.name
         ORDER BY points_total DESC`,
        [days, days, ...params]
      );
      rankedRows = rows;
    } else {
      const [rows] = await pool.query(
        `SELECT u.id, u.name, u.avatar_url, u.grade_class, u.points_total, u.level, u.streak_days, u.leaderboard_opt_out,
                i.name AS institution_name,
                RANK() OVER (ORDER BY u.points_total DESC) AS rank_position
         FROM users u
         LEFT JOIN institutions i ON u.institution_id = i.id
         ${whereClause}
         ORDER BY u.points_total DESC`,
        params
      );
      rankedRows = rows;
    }

    const maskRow = (u) => {
      const isMe = u.id === req.user.id;
      const { leaderboard_opt_out, ...rest } = u;
      return {
        ...rest,
        name: leaderboard_opt_out && !isMe ? 'Anonymous Learner' : u.name,
        is_current_user: isMe,
      };
    };

    const topRows = rankedRows.slice(0, maxLimit).map(maskRow);
    const myEntry = rankedRows.find((u) => u.id === req.user.id);
    const myRank = myEntry ? maskRow(myEntry) : null;

    return res.json({ success: true, data: topRows, my_rank: myRank });
  } catch (err) {
    next(err);
  }
});

// GET /api/points/my-stats — user's points, level, streak, badges, rank
router.get('/my-stats', async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [userRows] = await pool.query(
      'SELECT id, name, points_total, level, streak_days, longest_streak, avatar_url FROM users WHERE id = ?',
      [userId]
    );
    if (userRows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const user = userRows[0];

    // Global rank
    const [[{ rank_position }]] = await pool.query(
      `SELECT COUNT(*) + 1 AS rank_position FROM users WHERE points_total > ? AND is_active = 1`,
      [user.points_total]
    );

    // Institution rank
    const [[{ institution_rank }]] = await pool.query(
      `SELECT COUNT(*) + 1 AS institution_rank FROM users WHERE points_total > ? AND institution_id = ? AND is_active = 1`,
      [user.points_total, req.user.institution_id]
    );

    // Badges earned
    const [badges] = await pool.query(
      `SELECT b.id, b.name, b.description, b.icon_url, ub.earned_at
       FROM user_badges ub
       JOIN badges b ON ub.badge_id = b.id
       WHERE ub.user_id = ?
       ORDER BY ub.earned_at DESC`,
      [userId]
    );

    // Recent activity (last 10)
    const [recentActivity] = await pool.query(
      `SELECT id, action_type, description, points_earned, created_at
       FROM activity_logs
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 10`,
      [userId]
    );

    // Points to next level
    const nextLevelPoints = user.level * 500;
    const currentLevelPoints = (user.level - 1) * 500;
    const progressToNextLevel = user.points_total - currentLevelPoints;

    return res.json({
      success: true,
      data: {
        ...user,
        rank_position,
        institution_rank,
        badges,
        recent_activity: recentActivity,
        next_level_points: nextLevelPoints,
        progress_to_next_level: progressToNextLevel,
        points_needed: Math.max(0, nextLevelPoints - user.points_total),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/points/badges — all badges, mark which user has earned
router.get('/badges', async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [badges] = await pool.query(
      `SELECT b.id, b.name, b.description, b.icon_url, b.criteria_type, b.criteria_value, b.points_bonus,
              ub.earned_at,
              CASE WHEN ub.user_id IS NOT NULL THEN 1 ELSE 0 END AS is_earned
       FROM badges b
       LEFT JOIN user_badges ub ON ub.badge_id = b.id AND ub.user_id = ?
       ORDER BY b.criteria_value ASC`,
      [userId]
    );

    return res.json({ success: true, data: badges });
  } catch (err) {
    next(err);
  }
});

// GET /api/points/rewards — list active rewards with whether user can afford
router.get('/rewards', async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [[user]] = await pool.query('SELECT points_total FROM users WHERE id = ?', [userId]);

    const [rewards] = await pool.query(
      `SELECT r.id, r.name, r.description, r.points_cost, r.quantity_available, r.category,
              CASE WHEN ? >= r.points_cost THEN 1 ELSE 0 END AS can_afford,
              CASE WHEN rr.user_id IS NOT NULL THEN 1 ELSE 0 END AS already_redeemed
       FROM rewards r
       LEFT JOIN reward_redemptions rr ON rr.reward_id = r.id AND rr.user_id = ?
       WHERE r.is_active = 1
       ORDER BY r.points_cost ASC`,
      [user.points_total, userId]
    );

    return res.json({ success: true, data: rewards });
  } catch (err) {
    next(err);
  }
});

// POST /api/points/rewards/:id/redeem — deduct points, create redemption record
router.post('/rewards/:id/redeem', async (req, res, next) => {
  try {
    const rewardId = parseInt(req.params.id);
    const userId = req.user.id;

    const [rewardRows] = await pool.query(
      'SELECT id, name, points_cost, quantity_available, is_active FROM rewards WHERE id = ? AND is_active = 1',
      [rewardId]
    );
    if (rewardRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Reward not found.' });
    }

    const reward = rewardRows[0];

    if (reward.quantity_available !== null && reward.quantity_available <= 0) {
      return res.status(400).json({ success: false, message: 'Reward is out of stock.' });
    }

    // Check existing redemption
    const [existing] = await pool.query(
      'SELECT id FROM reward_redemptions WHERE user_id = ? AND reward_id = ?',
      [userId, rewardId]
    );
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'You have already redeemed this reward.' });
    }

    // Check user has enough points
    const [[user]] = await pool.query('SELECT points_total FROM users WHERE id = ?', [userId]);
    if (user.points_total < reward.points_cost) {
      return res.status(400).json({
        success: false,
        message: `Insufficient points. You need ${reward.points_cost} but have ${user.points_total}.`,
      });
    }

    // Deduct points and create record
    await pool.query(
      'UPDATE users SET points_total = points_total - ? WHERE id = ?',
      [reward.points_cost, userId]
    );

    const [redemptionResult] = await pool.query(
      'INSERT INTO reward_redemptions (user_id, reward_id, points_spent, redeemed_at) VALUES (?, ?, ?, NOW())',
      [userId, rewardId, reward.points_cost]
    );

    if (reward.quantity_available !== null && reward.quantity_available > 0) {
      await pool.query('UPDATE rewards SET quantity_available = quantity_available - 1 WHERE id = ?', [rewardId]);
    }

    // Log activity
    await pool.query(
      `INSERT INTO activity_logs (user_id, action_type, description, points_earned, created_at)
       VALUES (?, 'reward_redeemed', ?, ?, NOW())`,
      [userId, `Redeemed reward: ${reward.name}`, -reward.points_cost]
    );

    const [[updatedUser]] = await pool.query('SELECT points_total FROM users WHERE id = ?', [userId]);

    return res.json({
      success: true,
      message: `Successfully redeemed "${reward.name}".`,
      data: {
        redemption_id: redemptionResult.insertId,
        points_spent: reward.points_cost,
        points_remaining: updatedUser.points_total,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/points/unseen-rewards — unseen level-up and badge celebrations
router.get('/unseen-rewards', async (req, res, next) => {
  try {
    const [events] = await pool.query(
      `SELECT id, event_type, reference_id, title, description, created_at
       FROM reward_events
       WHERE user_id = ? AND is_seen = 0
       ORDER BY created_at ASC`,
      [req.user.id]
    );
    return res.json({ success: true, data: events });
  } catch (err) {
    next(err);
  }
});

// POST /api/points/unseen-rewards/mark-seen — mark celebration events as seen
router.post('/unseen-rewards/mark-seen', async (req, res, next) => {
  try {
    const { ids } = req.body || {};
    if (Array.isArray(ids) && ids.length > 0) {
      await pool.query(
        'UPDATE reward_events SET is_seen = 1 WHERE user_id = ? AND id IN (?)',
        [req.user.id, ids.map((id) => parseInt(id))]
      );
    } else {
      await pool.query('UPDATE reward_events SET is_seen = 1 WHERE user_id = ?', [req.user.id]);
    }
    return res.json({ success: true, message: 'Rewards marked as seen.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
