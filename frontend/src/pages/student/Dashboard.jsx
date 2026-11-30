import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Zap, BookOpen, Target, Flame, Award, ArrowRight, Trophy } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, BarChart, Bar, CartesianGrid } from 'recharts';
import api from '../../api/axios';
import { StatCard, Card, Badge, Spinner, Button } from '../../components/ui';

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/student')
      .then((res) => setData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner fullPage />;

  const stats = data?.stats || {};
  const user = data?.user || {};

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 rounded-3xl p-6 sm:p-8 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-white/15 px-3 py-1 rounded-full text-xs font-semibold mb-3">
            <span>🌿 Level {stats.level || 1} Eco Explorer</span>
            <span>·</span>
            <span>🔥 {stats.streak_days || 0} Day Streak</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Welcome back, {user.name || 'Student'}!</h1>
          <p className="text-emerald-100 text-sm mt-1">
            You've completed {stats.completed_lessons || 0} of {stats.total_lessons || 0} lessons and {stats.approved_challenges || 0} verified challenges.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/student/lessons">
            <Button className="bg-white text-emerald-700 hover:bg-emerald-50">
              Continue Learning <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link to="/student/challenges">
            <Button className="bg-emerald-800/60 hover:bg-emerald-800 text-white border border-emerald-400/30">
              Submit Challenge
            </Button>
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Zap} label="Eco-Points" value={stats.points_total || 0} subtext={`Level ${stats.level || 1}`} color="emerald" />
        <StatCard icon={BookOpen} label="Lessons Done" value={`${stats.completed_lessons || 0}/${stats.total_lessons || 0}`} subtext="Interactive modules" color="teal" />
        <StatCard icon={Target} label="Challenges Verified" value={stats.approved_challenges || 0} subtext={`${stats.pending_challenges || 0} pending review`} color="sky" />
        <StatCard icon={Flame} label="Current Streak" value={`${stats.streak_days || 0} days`} subtext={`${stats.badges_count || 0} badges earned`} color="amber" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Eco-Points Earned (Last 7 Days)">
          <div className="h-64">
            {data?.points_history?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.points_history}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="points" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">Complete lessons or challenges to see your points trend!</div>
            )}
          </div>
        </Card>

        <Card title="Learning Progress by Category">
          <div className="h-64">
            {data?.category_progress?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.category_progress}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="total" name="Total" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">No category data available.</div>
            )}
          </div>
        </Card>
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Active Eco Challenges" className="lg:col-span-2" action={<Link to="/student/challenges" className="text-xs font-semibold text-emerald-600 hover:underline">View All</Link>}>
          <div className="space-y-3">
            {(data?.upcoming_challenges || []).map((c) => (
              <div key={c.id} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-slate-800">{c.title}</span>
                    <Badge color="green">{c.type}</Badge>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{c.category} · +{c.points_reward} pts</p>
                </div>
                <Badge color={c.my_submission_status === 'approved' ? 'green' : c.my_submission_status === 'pending' ? 'amber' : 'slate'}>
                  {c.my_submission_status || 'Open'}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Recent Activity" action={<Award className="w-4 h-4 text-emerald-600" />}>
          <div className="space-y-3">
            {(data?.recent_activity || []).slice(0, 5).map((a) => (
              <div key={a.id} className="flex items-start justify-between gap-2 text-xs pb-2.5 border-b border-slate-100 last:border-0">
                <span className="text-slate-600">{a.description}</span>
                <span className="font-bold text-emerald-600 shrink-0">+{a.points_earned}</span>
              </div>
            ))}
            {(!data?.recent_activity || data.recent_activity.length === 0) && (
              <p className="text-xs text-slate-400">No recent activity yet.</p>
            )}
          </div>
          {data?.competitions?.length > 0 && (
            <div className="mt-4 pt-3 border-t border-slate-100">
              <Link to="/student/leaderboard" className="flex items-center gap-2 text-xs font-semibold text-teal-700 hover:underline">
                <Trophy className="w-4 h-4" /> {data.competitions[0].name} is live!
              </Link>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
