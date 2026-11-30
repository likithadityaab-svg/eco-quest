const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');
const { awardPoints, getISTDateString } = require('../helpers/points');

router.use(verifyToken);

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// GET /api/quizzes/daily — deterministic daily quiz based on IST date
router.get('/daily', async (req, res, next) => {
  try {
    const [quizzes] = await pool.query(
      `SELECT q.id, q.lesson_id, q.title, q.time_limit_minutes, q.pass_score, q.points_reward,
              l.title AS lesson_title, l.category
       FROM quizzes q
       JOIN lessons l ON q.lesson_id = l.id
       WHERE q.is_daily_eligible = 1 AND l.is_published = 1
       ORDER BY q.id ASC`
    );

    if (quizzes.length === 0) {
      return res.status(404).json({ success: false, message: 'No daily quiz available.' });
    }

    const todayIST = getISTDateString();
    const daySeed = Math.floor(new Date(`${todayIST}T00:00:00Z`).getTime() / (24 * 60 * 60 * 1000));
    const dailyQuiz = quizzes[daySeed % quizzes.length];

    const [[stats]] = await pool.query(
      `SELECT COUNT(*) AS attempt_count, COALESCE(MAX(score), 0) AS best_score, MAX(passed) AS has_passed
       FROM quiz_attempts
       WHERE user_id = ? AND quiz_id = ? AND status = 'completed'`,
      [req.user.id, dailyQuiz.id]
    );

    return res.json({
      success: true,
      data: {
        ...dailyQuiz,
        date: todayIST,
        attempt_count: stats.attempt_count,
        best_score: stats.best_score,
        has_passed: !!stats.has_passed,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/quizzes/lesson/:lessonId — get quiz metadata & questions (without correct_option)
router.get('/lesson/:lessonId', async (req, res, next) => {
  try {
    const lessonId = parseInt(req.params.lessonId);

    const [quizzes] = await pool.query(
      'SELECT id, lesson_id, title, time_limit_minutes, pass_score, points_reward FROM quizzes WHERE lesson_id = ?',
      [lessonId]
    );

    if (quizzes.length === 0) {
      return res.status(404).json({ success: false, message: 'No quiz found for this lesson.' });
    }

    const quiz = quizzes[0];

    const [questions] = await pool.query(
      `SELECT id, question_text, options_json, order_index
       FROM quiz_questions
       WHERE quiz_id = ?
       ORDER BY order_index ASC`,
      [quiz.id]
    );

    const [[stats]] = await pool.query(
      `SELECT COUNT(*) AS attempt_count, COALESCE(MAX(score), 0) AS best_score, MAX(passed) AS has_passed
       FROM quiz_attempts
       WHERE user_id = ? AND quiz_id = ? AND status = 'completed'`,
      [req.user.id, quiz.id]
    );

    const parsedQuestions = questions.map((q) => {
      const opts = q.options_json ? JSON.parse(q.options_json) : [];
      return {
        ...q,
        options_json: opts,
        options: opts,
      };
    });

    return res.json({
      success: true,
      data: {
        ...quiz,
        attempt_count: stats.attempt_count,
        best_score: stats.best_score,
        has_passed: !!stats.has_passed,
        questions: parsedQuestions,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/quizzes/:id/start — start a timed attempt with shuffled questions & options
router.post('/:id/start', async (req, res, next) => {
  try {
    const quizId = parseInt(req.params.id);
    const userId = req.user.id;

    const [quizRows] = await pool.query(
      'SELECT id, lesson_id, title, time_limit_minutes, pass_score, points_reward FROM quizzes WHERE id = ?',
      [quizId]
    );
    if (quizRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Quiz not found.' });
    }
    const quiz = quizRows[0];

    const [questions] = await pool.query(
      'SELECT id, question_text, options_json FROM quiz_questions WHERE quiz_id = ?',
      [quizId]
    );
    if (questions.length === 0) {
      return res.status(400).json({ success: false, message: 'Quiz has no questions.' });
    }

    const shuffledQuestions = shuffleArray(questions);
    const optionMap = {};
    const clientQuestions = shuffledQuestions.map((q) => {
      const rawOpts = q.options_json ? JSON.parse(q.options_json) : [];
      const indices = shuffleArray(rawOpts.map((_, idx) => idx));
      optionMap[q.id] = indices; // shuffledIdx -> originalIdx
      const shuffledOpts = indices.map((origIdx) => rawOpts[origIdx]);
      return {
        id: q.id,
        question_text: q.question_text,
        options_json: shuffledOpts,
        options: shuffledOpts,
      };
    });

    const ttlMinutes = quiz.time_limit_minutes > 0 ? quiz.time_limit_minutes : 1440;
    const [result] = await pool.query(
      `INSERT INTO quiz_attempts (user_id, quiz_id, shuffled_order_json, status, started_at, expires_at, completed_at)
       VALUES (?, ?, ?, 'in_progress', NOW(), DATE_ADD(NOW(), INTERVAL ? MINUTE), NULL)`,
      [userId, quizId, JSON.stringify(optionMap), ttlMinutes]
    );

    return res.status(201).json({
      success: true,
      data: {
        attempt_id: result.insertId,
        ...quiz,
        questions: clientQuestions,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/quizzes/:id/attempt — grade on server, prevent double-submit & point farming
router.post('/:id/attempt', async (req, res, next) => {
  try {
    const quizId = parseInt(req.params.id);
    const userId = req.user.id;
    const { answers, attempt_id } = req.body;

    if (!answers || (Array.isArray(answers) && answers.length === 0) || (typeof answers === 'object' && Object.keys(answers).length === 0)) {
      return res.status(400).json({ success: false, message: 'Answers are required.' });
    }

    const [quizRows] = await pool.query(
      'SELECT id, title, pass_score, points_reward FROM quizzes WHERE id = ?',
      [quizId]
    );
    if (quizRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Quiz not found.' });
    }
    const quiz = quizRows[0];

    let optionMap = null;
    if (attempt_id) {
      const [attRows] = await pool.query(
        'SELECT id, status, expires_at, shuffled_order_json FROM quiz_attempts WHERE id = ? AND user_id = ? AND quiz_id = ?',
        [parseInt(attempt_id), userId, quizId]
      );
      if (attRows.length === 0) {
        return res.status(404).json({ success: false, message: 'Quiz attempt not found.' });
      }
      const attempt = attRows[0];
      if (attempt.status === 'completed') {
        return res.status(409).json({ success: false, message: 'This quiz attempt has already been submitted.' });
      }
      if (attempt.status === 'expired' || (attempt.expires_at && new Date(attempt.expires_at) < new Date())) {
        await pool.query("UPDATE quiz_attempts SET status = 'expired' WHERE id = ?", [attempt.id]);
        return res.status(400).json({ success: false, message: 'This quiz attempt has expired. Please start a new attempt.' });
      }
      if (attempt.shuffled_order_json) {
        optionMap = JSON.parse(attempt.shuffled_order_json);
      }
    }

    const [questions] = await pool.query(
      'SELECT id, question_text, correct_option, explanation FROM quiz_questions WHERE quiz_id = ? ORDER BY order_index ASC',
      [quizId]
    );

    if (questions.length === 0) {
      return res.status(400).json({ success: false, message: 'Quiz has no questions.' });
    }

    let correctCount = 0;
    const feedback = [];

    questions.forEach((q) => {
      let chosen;
      if (Array.isArray(answers)) {
        const found = answers.find((a) => parseInt(a.question_id) === q.id);
        chosen = found ? parseInt(found.selected_answer) : null;
      } else {
        chosen = answers[q.id] !== undefined ? parseInt(answers[q.id]) : null;
      }

      // Translate shuffled option index back to original option index if applicable
      let originalChosen = chosen;
      if (chosen !== null && optionMap && optionMap[q.id]) {
        originalChosen = optionMap[q.id][chosen] !== undefined ? optionMap[q.id][chosen] : null;
      }

      const isCorrect = originalChosen !== null && originalChosen === q.correct_option;
      if (isCorrect) correctCount += 1;

      feedback.push({
        question_id: q.id,
        question_text: q.question_text,
        is_correct: isCorrect,
        correct_option: q.correct_option,
        explanation: q.explanation,
      });
    });

    const totalQuestions = questions.length;
    const score = Math.round((correctCount / totalQuestions) * 100);
    const passed = score >= quiz.pass_score;

    // Check previous best completed attempt BEFORE recording this one
    const [[prevStats]] = await pool.query(
      `SELECT COALESCE(MAX(score), 0) AS best_score, COALESCE(MAX(passed), 0) AS has_passed
       FROM quiz_attempts
       WHERE user_id = ? AND quiz_id = ? AND status = 'completed'`,
      [userId, quizId]
    );

    let savedAttemptId = attempt_id ? parseInt(attempt_id) : null;
    if (savedAttemptId) {
      await pool.query(
        `UPDATE quiz_attempts
         SET answers_json = ?, score = ?, passed = ?, status = 'completed', completed_at = NOW()
         WHERE id = ?`,
        [JSON.stringify(answers), score, passed ? 1 : 0, savedAttemptId]
      );
    } else {
      const [attemptResult] = await pool.query(
        `INSERT INTO quiz_attempts (user_id, quiz_id, answers_json, score, passed, status, started_at, completed_at)
         VALUES (?, ?, ?, ?, ?, 'completed', NOW(), NOW())`,
        [userId, quizId, JSON.stringify(answers), score, passed ? 1 : 0]
      );
      savedAttemptId = attemptResult.insertId;
    }

    // Anti-farming reward calculation
    let pointsAwarded = 0;
    let pointsData = null;
    if (passed) {
      if (!prevStats.has_passed) {
        pointsAwarded = Math.max(1, Math.round((quiz.points_reward * score) / 100));
        pointsData = await awardPoints(
          pool,
          userId,
          pointsAwarded,
          `Passed quiz: ${quiz.title} (${score}%)`,
          'quiz_pass',
          `quiz_pass:${userId}:${quizId}`
        );
      } else if (score > prevStats.best_score) {
        const diff = score - prevStats.best_score;
        pointsAwarded = Math.round((quiz.points_reward * diff) / 100);
        if (pointsAwarded > 0) {
          pointsData = await awardPoints(
            pool,
            userId,
            pointsAwarded,
            `Improved quiz score: ${quiz.title} (${prevStats.best_score}% → ${score}%)`,
            'quiz_improve',
            `quiz_improve:${userId}:${quizId}:${score}`
          );
        }
      }
    }

    return res.json({
      success: true,
      data: {
        attempt_id: savedAttemptId,
        score,
        score_percent: score,
        correct_count: correctCount,
        total_questions: totalQuestions,
        passed,
        pass_score: quiz.pass_score,
        points_awarded: pointsAwarded,
        feedback,
        ...(pointsData && {
          points_total: pointsData.points_total,
          level: pointsData.level,
          level_up: pointsData.level_up,
          new_badges: pointsData.new_badges,
        }),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/quizzes/:id/my-attempts — user's completed attempts for a quiz
router.get('/:id/my-attempts', async (req, res, next) => {
  try {
    const quizId = parseInt(req.params.id);
    const userId = req.user.id;

    const [attempts] = await pool.query(
      `SELECT id, score, passed, completed_at
       FROM quiz_attempts
       WHERE user_id = ? AND quiz_id = ? AND status = 'completed'
       ORDER BY completed_at DESC`,
      [userId, quizId]
    );

    return res.json({ success: true, data: attempts });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
