import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Clock, CheckCircle2, XCircle, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../contexts/AuthContext';
import { Button, Card, Spinner } from '../../components/ui';

export default function Quiz() {
  const { lessonId } = useParams();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [quiz, setQuiz] = useState(null);
  const [attemptId, setAttemptId] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(600);

  const startQuiz = async () => {
    setLoading(true);
    try {
      const metaRes = await api.get(`/quizzes/lesson/${lessonId}`);
      const startRes = await api.post(`/quizzes/${metaRes.data.data.id}/start`);
      setQuiz(startRes.data.data);
      setAttemptId(startRes.data.data.attempt_id);
      setTimeLeft((startRes.data.data?.time_limit_minutes || 10) * 60);
    } catch {
      toast.error('No quiz found for this lesson');
      navigate(`/student/lessons/${lessonId}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    startQuiz();
  }, [lessonId]);

  useEffect(() => {
    if (!quiz || result) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [quiz, result]);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await api.post(`/quizzes/${quiz.id}/attempt`, { answers, attempt_id: attemptId });
      setResult(res.data.data);
      if (res.data.data.passed) {
        toast.success(`Passed! Score: ${res.data.data.score}%`);
        refreshUser();
      } else {
        toast.error(`Score: ${res.data.data.score}%. Try again!`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner fullPage />;
  if (!quiz) return null;

  const mins = Math.floor(timeLeft / 60);
  const secs = String(timeLeft % 60).padStart(2, '0');

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <button onClick={() => navigate(`/student/lessons/${lessonId}`)} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-emerald-700">
        <ArrowLeft className="w-4 h-4" /> Back to Lesson
      </button>

      <div className="flex items-center justify-between bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-xl font-extrabold text-slate-800">{quiz.title}</h1>
          <p className="text-xs text-slate-500">Pass score: {quiz.pass_score}% · Reward: +{quiz.points_reward} pts</p>
        </div>
        {!result && (
          <div className="flex items-center gap-2 bg-amber-50 text-amber-700 px-3.5 py-2 rounded-xl font-bold text-sm">
            <Clock className="w-4 h-4" /> {mins}:{secs}
          </div>
        )}
      </div>

      {result ? (
        <Card>
          <div className="text-center py-6">
            {result.passed ? (
              <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-3" />
            ) : (
              <XCircle className="w-16 h-16 text-rose-500 mx-auto mb-3" />
            )}
            <h2 className="text-2xl font-extrabold text-slate-800">
              {result.passed ? 'Congratulations! You Passed!' : 'Keep Learning & Try Again'}
            </h2>
            <p className="text-slate-500 mt-1">
              You scored <strong className="text-slate-800">{result.score}%</strong> ({result.correct_count}/{result.total_questions} correct)
            </p>
            {result.points_awarded > 0 && (
              <p className="mt-2 inline-block bg-emerald-100 text-emerald-800 px-4 py-1 rounded-full text-sm font-bold">
                +{result.points_awarded} Eco-Points Earned!
              </p>
            )}
          </div>

          <div className="mt-6 space-y-4 border-t border-slate-100 pt-6">
            {(result.feedback || []).map((fb, idx) => (
              <div key={idx} className={`p-4 rounded-xl border ${fb.is_correct ? 'bg-emerald-50/50 border-emerald-200' : 'bg-rose-50/50 border-rose-200'}`}>
                <p className="font-semibold text-sm text-slate-800">{fb.question_text}</p>
                <p className="text-xs text-slate-600 mt-1">{fb.explanation}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <Button variant="outline" onClick={() => { setResult(null); setAnswers({}); startQuiz(); }}>Retry Quiz</Button>
            <Button onClick={() => navigate('/student/lessons')}>Back to Lessons</Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {(quiz.questions || []).map((q, idx) => {
            const opts = typeof q.options_json === 'string' ? JSON.parse(q.options_json) : q.options_json;
            return (
              <Card key={q.id}>
                <p className="font-bold text-slate-800 mb-3">
                  {idx + 1}. {q.question_text}
                </p>
                <div className="space-y-2">
                  {opts.map((opt, oIdx) => (
                    <label
                      key={oIdx}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition ${
                        answers[q.id] === oIdx ? 'bg-emerald-50 border-emerald-500 text-emerald-900' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q_${q.id}`}
                        checked={answers[q.id] === oIdx}
                        onChange={() => setAnswers({ ...answers, [q.id]: oIdx })}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <span className="text-sm">{opt}</span>
                    </label>
                  ))}
                </div>
              </Card>
            );
          })}
          <Button onClick={handleSubmit} loading={submitting} size="lg" className="w-full">
            Submit Quiz Answers
          </Button>
        </div>
      )}
    </div>
  );
}
