const pool = require('../config/db');

/**
 * Award eco-points to a user, log the activity, check level-up,
 * and automatically grant any newly qualified badges.
 *
 * @param {object|null} dbOrConn - pool or connection (uses pool if null)
 * @param {number} userId
 * @param {number} amount
 * @param {string} description
 * @param {string} actionType
 * @returns {Promise<{points_total: number, level: number, new_badges: Array}>}
 */
async function awardPoints(dbOrConn, userId, amount, description = 'Points awarded', actionType = 'points_earned') {
  const db = dbOrConn || pool;

  // 1. Update user's total points
  await db.query(
    'UPDATE users SET points_total = points_total + ?, last_active = NOW() WHERE id = ?',
    [amount, userId]
  );

  // 2. Log activity
  await db.query(
    'INSERT INTO activity_logs (user_id, action_type, points_earned, description) VALUES (?, ?, ?, ?)',
    [userId, actionType, amount, description]
  );

  // 3. Fetch updated user stats & compute new level (every 200 points = 1 level)
  const [[user]] = await db.query(
    'SELECT id, points_total, level, streak_days FROM users WHERE id = ?',
    [userId]
  );

  const newLevel = Math.max(1, Math.floor(user.points_total / 200) + 1);
  if (newLevel !== user.level) {
    await db.query('UPDATE users SET level = ? WHERE id = ?', [newLevel, userId]);
    await db.query(
      'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
      [userId, 'Level Up! 🎉', `Congratulations! You reached Level ${newLevel}!`, 'level_up']
    );
  }

  // 4. Check & award eligible badges
  const [[{ lessons_done }]] = await db.query(
    "SELECT COUNT(*) AS lessons_done FROM lesson_progress WHERE user_id = ? AND status = 'completed'",
    [userId]
  );
  const [[{ challenges_done }]] = await db.query(
    "SELECT COUNT(*) AS challenges_done FROM challenge_submissions WHERE user_id = ? AND status = 'approved'",
    [userId]
  );

  const [unearnedBadges] = await db.query(
    `SELECT b.* FROM badges b
     WHERE b.id NOT IN (SELECT badge_id FROM user_badges WHERE user_id = ?)`,
    [userId]
  );

  const newBadges = [];
  for (const badge of unearnedBadges) {
    let earned = false;
    if (badge.criteria_type === 'points' && user.points_total >= badge.criteria_value) earned = true;
    if (badge.criteria_type === 'lessons' && lessons_done >= badge.criteria_value) earned = true;
    if (badge.criteria_type === 'challenges' && challenges_done >= badge.criteria_value) earned = true;
    if (badge.criteria_type === 'streak' && user.streak_days >= badge.criteria_value) earned = true;

    if (earned) {
      await db.query('INSERT IGNORE INTO user_badges (user_id, badge_id) VALUES (?, ?)', [userId, badge.id]);
      if (badge.points_bonus > 0) {
        await db.query('UPDATE users SET points_total = points_total + ? WHERE id = ?', [badge.points_bonus, userId]);
      }
      await db.query(
        'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
        [userId, `Badge Earned: ${badge.name}`, `${badge.description} (+${badge.points_bonus} bonus pts)`, 'badge']
      );
      newBadges.push(badge);
    }
  }

  const [[finalUser]] = await db.query('SELECT points_total, level FROM users WHERE id = ?', [userId]);

  return {
    points_total: finalUser.points_total,
    level: finalUser.level,
    new_badges: newBadges,
  };
}

module.exports = { awardPoints };
