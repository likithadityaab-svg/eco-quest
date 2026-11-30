const pool = require('../config/db');

const STREAK_ACTIONS = new Set(['lesson_complete', 'quiz_pass', 'quiz_improve', 'challenge_complete']);
const STREAK_MILESTONES = [
  { days: 3, bonus: 15 },
  { days: 7, bonus: 35 },
  { days: 30, bonus: 100 },
];

/**
 * Return YYYY-MM-DD in India Standard Time (Asia/Kolkata).
 * @param {Date} date
 * @returns {string}
 */
function getISTDateString(date = new Date()) {
  const ist = new Date(date.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const y = ist.getFullYear();
  const m = String(ist.getMonth() + 1).padStart(2, '0');
  const d = String(ist.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Compute consecutive active days ending today or yesterday (IST).
 * @param {string[]} sortedDescDates - YYYY-MM-DD strings sorted descending
 * @param {string} todayIST
 * @param {string} yesterdayIST
 * @returns {number}
 */
function computeCurrentStreak(sortedDescDates, todayIST, yesterdayIST) {
  if (!sortedDescDates || sortedDescDates.length === 0) return 0;
  const latest = sortedDescDates[0];
  if (latest !== todayIST && latest !== yesterdayIST) return 0;

  let streak = 1;
  let expected = new Date(`${latest}T00:00:00Z`);
  for (let i = 1; i < sortedDescDates.length; i += 1) {
    expected.setUTCDate(expected.getUTCDate() - 1);
    const expectedStr = expected.toISOString().slice(0, 10);
    if (sortedDescDates[i] === expectedStr) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

async function updateStreakIST(db, userId) {
  const now = new Date();
  const todayIST = getISTDateString(now);
  const yesterdayDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const yesterdayIST = getISTDateString(yesterdayDate);

  await db.query(
    'INSERT IGNORE INTO activity_days (user_id, activity_date) VALUES (?, ?)',
    [userId, todayIST]
  );

  const [rows] = await db.query(
    "SELECT DATE_FORMAT(activity_date, '%Y-%m-%d') AS d FROM activity_days WHERE user_id = ? ORDER BY activity_date DESC",
    [userId]
  );
  const dates = rows.map((r) => r.d);
  const currentStreak = computeCurrentStreak(dates, todayIST, yesterdayIST);

  const [[userRow]] = await db.query('SELECT longest_streak FROM users WHERE id = ?', [userId]);
  const longestStreak = Math.max(userRow?.longest_streak || 0, currentStreak);

  await db.query(
    'UPDATE users SET streak_days = ?, longest_streak = ? WHERE id = ?',
    [currentStreak, longestStreak, userId]
  );

  for (const m of STREAK_MILESTONES) {
    if (currentStreak === m.days) {
      const key = `streak_bonus:${userId}:${m.days}:${todayIST}`;
      const [existing] = await db.query('SELECT id FROM activity_logs WHERE idempotency_key = ?', [key]);
      if (existing.length === 0) {
        await db.query('UPDATE users SET points_total = points_total + ? WHERE id = ?', [m.bonus, userId]);
        await db.query(
          `INSERT INTO activity_logs (user_id, action_type, points_earned, description, idempotency_key)
           VALUES (?, 'streak_bonus', ?, ?, ?)`,
          [userId, m.bonus, `${m.days}-day eco streak milestone bonus!`, key]
        );
      }
    }
  }

  return { streak_days: currentStreak, longest_streak: longestStreak };
}

/**
 * Award eco-points idempotently, update IST streak, check configurable levels,
 * and grant newly qualified badges + unseen celebration events.
 */
async function awardPoints(
  dbOrConn,
  userId,
  amount,
  description = 'Points awarded',
  actionType = 'points_earned',
  idempotencyKey = null
) {
  const isPool = !dbOrConn || typeof dbOrConn.getConnection === 'function';
  const conn = isPool ? await (dbOrConn || pool).getConnection() : dbOrConn;

  try {
    if (isPool) await conn.beginTransaction();

    if (idempotencyKey) {
      const [dup] = await conn.query(
        'SELECT id FROM activity_logs WHERE idempotency_key = ?',
        [idempotencyKey]
      );
      if (dup.length > 0) {
        const [[existingUser]] = await conn.query(
          'SELECT points_total, level, streak_days, longest_streak FROM users WHERE id = ?',
          [userId]
        );
        if (isPool) await conn.commit();
        return {
          ...existingUser,
          level_up: false,
          new_badges: [],
          already_awarded: true,
        };
      }
    }

    if (amount !== 0) {
      await conn.query(
        'UPDATE users SET points_total = GREATEST(0, points_total + ?), last_active = NOW() WHERE id = ?',
        [amount, userId]
      );
    } else {
      await conn.query('UPDATE users SET last_active = NOW() WHERE id = ?', [userId]);
    }

    await conn.query(
      'INSERT INTO activity_logs (user_id, action_type, points_earned, description, idempotency_key) VALUES (?, ?, ?, ?, ?)',
      [userId, actionType, amount, description, idempotencyKey]
    );

    if (STREAK_ACTIONS.has(actionType)) {
      await updateStreakIST(conn, userId);
    }

    const [[user]] = await conn.query(
      'SELECT id, points_total, level, streak_days, longest_streak FROM users WHERE id = ?',
      [userId]
    );

    // Evaluate configurable levels table (fallback to 200-pt steps if table empty)
    const [levels] = await conn.query('SELECT id, name, min_points, level_order FROM levels ORDER BY level_order ASC');
    let newLevel = user.level;
    let newLevelName = `Level ${user.level}`;
    if (levels.length > 0) {
      for (const lvl of levels) {
        if (user.points_total >= lvl.min_points) {
          newLevel = lvl.level_order;
          newLevelName = lvl.name;
        }
      }
    } else {
      newLevel = Math.max(1, Math.floor(user.points_total / 200) + 1);
      newLevelName = `Level ${newLevel}`;
    }

    let levelUp = false;
    if (newLevel > user.level) {
      levelUp = true;
      await conn.query('UPDATE users SET level = ? WHERE id = ?', [newLevel, userId]);
      await conn.query(
        'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
        [userId, `Level Up: ${newLevelName}!`, `Congratulations! You reached Level ${newLevel} (${newLevelName})!`, 'level_up']
      );
      await conn.query(
        `INSERT INTO reward_events (user_id, event_type, reference_id, title, description)
         VALUES (?, 'level_up', ?, ?, ?)`,
        [userId, newLevel, `Reached ${newLevelName}!`, `You are now Level ${newLevel} with ${user.points_total} Eco-Points.`]
      );
    }

    // Evaluate badge rules
    const [[{ lessons_done }]] = await conn.query(
      "SELECT COUNT(*) AS lessons_done FROM lesson_progress WHERE user_id = ? AND status = 'completed'",
      [userId]
    );
    const [[{ challenges_done }]] = await conn.query(
      "SELECT COUNT(*) AS challenges_done FROM challenge_submissions WHERE user_id = ? AND status = 'approved'",
      [userId]
    );
    const [[{ quizzes_passed }]] = await conn.query(
      'SELECT COUNT(DISTINCT quiz_id) AS quizzes_passed FROM quiz_attempts WHERE user_id = ? AND passed = 1',
      [userId]
    );
    const [[{ perfect_quizzes }]] = await conn.query(
      'SELECT COUNT(*) AS perfect_quizzes FROM quiz_attempts WHERE user_id = ? AND score = 100',
      [userId]
    );

    const [unearnedBadges] = await conn.query(
      'SELECT b.* FROM badges b WHERE b.id NOT IN (SELECT badge_id FROM user_badges WHERE user_id = ?)',
      [userId]
    );

    const newBadges = [];
    for (const badge of unearnedBadges) {
      let earned = false;
      if (badge.criteria_type === 'points' && user.points_total >= badge.criteria_value) earned = true;
      if (badge.criteria_type === 'lessons' && lessons_done >= badge.criteria_value) earned = true;
      if (badge.criteria_type === 'first_lesson' && lessons_done >= 1) earned = true;
      if (badge.criteria_type === 'challenges' && challenges_done >= badge.criteria_value) earned = true;
      if (badge.criteria_type === 'streak' && user.streak_days >= badge.criteria_value) earned = true;
      if (badge.criteria_type === 'quizzes_passed' && quizzes_passed >= badge.criteria_value) earned = true;
      if (badge.criteria_type === 'perfect_quiz' && perfect_quizzes >= badge.criteria_value) earned = true;
      if (badge.criteria_type === 'category_challenges' && badge.criteria_category) {
        const [[{ cat_done }]] = await conn.query(
          `SELECT COUNT(*) AS cat_done
           FROM challenge_submissions cs
           JOIN challenges c ON cs.challenge_id = c.id
           WHERE cs.user_id = ? AND cs.status = 'approved' AND c.category = ?`,
          [userId, badge.criteria_category]
        );
        if (cat_done >= badge.criteria_value) earned = true;
      }

      if (earned) {
        const [ins] = await conn.query(
          'INSERT IGNORE INTO user_badges (user_id, badge_id) VALUES (?, ?)',
          [userId, badge.id]
        );
        if (ins.affectedRows > 0) {
          if (badge.points_bonus > 0) {
            const bonusKey = `badge_bonus:${userId}:${badge.id}`;
            await conn.query('UPDATE users SET points_total = points_total + ? WHERE id = ?', [badge.points_bonus, userId]);
            await conn.query(
              `INSERT IGNORE INTO activity_logs (user_id, action_type, points_earned, description, idempotency_key)
               VALUES (?, 'badge_bonus', ?, ?, ?)`,
              [userId, badge.points_bonus, `Badge bonus: ${badge.name}`, bonusKey]
            );
          }
          await conn.query(
            'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
            [userId, `Badge Earned: ${badge.name}`, `${badge.description} (+${badge.points_bonus} bonus pts)`, 'badge']
          );
          await conn.query(
            `INSERT INTO reward_events (user_id, event_type, reference_id, title, description)
             VALUES (?, 'badge', ?, ?, ?)`,
            [userId, badge.id, `Badge Unlocked: ${badge.name}`, badge.description]
          );
          newBadges.push(badge);
        }
      }
    }

    const [[finalUser]] = await conn.query(
      'SELECT points_total, level, streak_days, longest_streak FROM users WHERE id = ?',
      [userId]
    );

    if (isPool) await conn.commit();

    return {
      points_total: finalUser.points_total,
      level: finalUser.level,
      level_name: newLevelName,
      level_up: levelUp,
      streak_days: finalUser.streak_days,
      longest_streak: finalUser.longest_streak,
      new_badges: newBadges,
    };
  } catch (err) {
    if (isPool) await conn.rollback();
    throw err;
  } finally {
    if (isPool) conn.release();
  }
}

module.exports = { awardPoints, getISTDateString, computeCurrentStreak };
