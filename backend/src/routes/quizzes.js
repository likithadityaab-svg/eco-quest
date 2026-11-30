const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth');
const { awardPoints } = require('../helpers/points');

router.use(verifyToken);

// GET /api/quizzes/lesson/:lessonId — get quiz with questions for a lesson
router.get('/lesson/:lessonId', async (req, res, next) => {
  try {
    const lessonId = parseInt(req.params.lessonId);

    const [quizzes] = await pool.query(
      'SELECT id, title, description, pass_score, points_reward, lesson_id FROM quizzes WHERE lesson_id = ? AND is_active = 1',
      [lessonId]
    );

    if (quizzes.length === 0) {
      return res.status(404).json({ success: false, message: 'No quiz found for this lesson.' });
    }

    const quiz = quizzes[0];

    const [questions] = await pool.query(
      `SELECT id, question_text, question_type, options_json, points_value, order_index
       FROM quiz_questions
       WHERE quiz_id = ?
       ORDER BY order_index ASC`,
      [quiz.id]
    );

    // Parse options_json for each question
    const parsedQuestions = questions.map(q => ({
      ...q,
      options: q.options_json ? JSON.parse(q.options_json) : [],
      options_json: undefined,
    }));

    return res.json({ success: true, data: { ...quiz, questions: parsedQuestions } });
  } catch (err) {
    next(err);
  }
});

// POST /api/quizzes/:id/attempt — submit answers, calculate score, award points if passed
router.post('/:id/attempt', async (req, res, next) => {
  try {
    const quizId = parseInt(req.params.id);
    const userId = req.user.id;
    const { answers } = req.body; // Array of { question_id, selected_answer }

    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ success: false, message: 'Answers array is required.' });
    }

    const [quizRows] = await pool.query(
      'SELECT id, title, pass_score, points_reward FROM quizzes WHERE id = ? AND is_active = 1',
      [quizId]
    );
    if (quizRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Quiz not found.' });
    }
    const quiz = quizRows[0];

    const [questions] = await pool.query(
      'SELECT id, correct_answer, points_value FROM quiz_questions WHERE quiz_id = ?',
      [quizId]
    );

    if (questions.length === 0) {
      return res.status(400).json({ success: false, message: 'Quiz has no questions.' });
    }

    // Build a map for fast lookup
    const questionMap = {};
    questions.forEach(q => { questionMap[q.id] = q; });

    let totalPoints = 0;
    let earnedPoints = 0;
    const results = [];

    questions.forEach(q => {
      totalPoints += q.points_value;
      const userAnswer = answers.find(a => parseInt(a.question_id) === q.id);
      const isCorrect = userAnswer && String(userAnswer.selected_answer).trim() === String(q.correct_answer).trim();
      if (isCorrect) earnedPoints += q.points_value;
      results.push({ question_id: q.id, is_correct: !!isCorrect, correct_answer: q.correct_answer });
    });

    const scorePercent = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
    const passed = scorePercent >= quiz.pass_score;

    const [attemptResult] = await pool.query(
      `INSERT INTO quiz_attempts (user_id, quiz_id, score_percent, passed, answers_json, attempted_at)
       VALUES (?, ?, ?, ?, ?, NOW())`,
      [userId, quizId, scorePercent, passed ? 1 : 0, JSON.stringify(answers)]
    );

    let pointsData = null;
    if (passed) {
      pointsData = await awardPoints(pool, userId, quiz.points_reward, `Passed quiz: ${quiz.title}`, 'quiz_pass');
    }

    return res.json({
      success: true,
      data: {
        attempt_id: attemptResult.insertId,
        score_percent: scorePercent,
        passed,
        pass_score: quiz.pass_score,
        earned_points: earnedPoints,
        total_points: totalPoints,
        results,
        ...(passed && {
          points_awarded: quiz.points_reward,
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

// GET /api/quizzes/:id/my-attempts — user's attempts for a quiz
router.get('/:id/my-attempts', async (req, res, next) => {
  try {
    const quizId = parseInt(req.params.id);
    const userId = req.user.id;

    const [attempts] = await pool.query(
      `SELECT id, score_percent, passed, attempted_at
       FROM quiz_attempts
       WHERE user_id = ? AND quiz_id = ?
       ORDER BY attempted_at DESC`,
      [userId, quizId]
    );

    return res.json({ success: true, data: attempts });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
