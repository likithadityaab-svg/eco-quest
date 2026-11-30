import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, HelpCircle, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../contexts/AuthContext';
import { Badge, Button, Card, Spinner } from '../../components/ui';

export default function LessonDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [lesson, setLesson] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/lessons/${id}`);
        setLesson(res.data.data);
        await api.post(`/lessons/${id}/start`).catch(() => {});
        const qRes = await api.get(`/quizzes/lesson/${id}`).catch(() => null);
        if (qRes?.data?.data) setQuiz(qRes.data.data);
      } catch {
        toast.error('Lesson not found');
        navigate('/student/lessons');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleComplete = async () => {
    setCompleting(true);
    try {
      const res = await api.post(`/lessons/${id}/complete`, { score: 100 });
      toast.success(res.data.message || 'Lesson completed! Points awarded!');
      setLesson((prev) => ({ ...prev, progress_status: 'completed' }));
      refreshUser();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not complete lesson');
    } finally {
      setCompleting(false);
    }
  };

  if (loading) return <Spinner fullPage />;
  if (!lesson) return null;

  let sections = [];
  try {
    const parsed = typeof lesson.content_json === 'string' ? JSON.parse(lesson.content_json) : lesson.content_json;
    sections = parsed?.sections || [];
  } catch {
    sections = [];
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <button onClick={() => navigate('/student/lessons')} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-emerald-700">
        <ArrowLeft className="w-4 h-4" /> Back to Lessons
      </button>

      <div className="bg-gradient-to-r from-emerald-700 to-teal-600 rounded-3xl p-8 text-white">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <Badge color="green">{lesson.category}</Badge>
          <span className="text-xs bg-white/20 px-2.5 py-0.5 rounded-full capitalize">{lesson.difficulty}</span>
          <span className="text-xs bg-white/20 px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <Clock className="w-3 h-3" /> {lesson.duration_minutes} mins
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold">{lesson.title}</h1>
        <p className="text-emerald-100 mt-2">{lesson.description}</p>
      </div>

      <Card>
        <div className="space-y-6">
          {sections.length > 0 ? (
            sections.map((sec, idx) => (
              <div key={idx} className="pb-5 border-b border-slate-100 last:border-0 last:pb-0">
                <h3 className="text-lg font-bold text-slate-800 mb-2">
                  {idx + 1}. {sec.heading}
                </h3>
                <p className="text-slate-600 leading-relaxed">{sec.body}</p>
              </div>
            ))
          ) : (
            <p className="text-slate-600">{lesson.description}</p>
          )}
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          {lesson.progress_status === 'completed' ? (
            <div className="inline-flex items-center gap-2 text-emerald-600 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5" /> Lesson Completed
            </div>
          ) : (
            <Button onClick={handleComplete} loading={completing}>
              <CheckCircle2 className="w-4 h-4" /> Mark Complete (+{lesson.points_reward} pts)
            </Button>
          )}

          {quiz && (
            <Link to={`/student/quiz/${id}`}>
              <Button variant="secondary">
                <HelpCircle className="w-4 h-4" /> Take Lesson Quiz (+{quiz.points_reward} pts)
              </Button>
            </Link>
          )}
        </div>
      </Card>
    </div>
  );
}
