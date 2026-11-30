import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, Users, Target, CheckCircle2 } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import api from '../../api/axios';
import { StatCard, Card, Badge, Button, Spinner } from '../../components/ui';

const COLORS = ['#f59e0b', '#10b981', '#ef4444'];

export default function TeacherDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/teacher')
      .then((res) => setData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner fullPage />;

  const stats = data?.stats || {};
  const pieData = (data?.submission_stats || []).map((s) => ({ name: s.status, value: s.count }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800">Teacher Dashboard</h1>
          <p className="text-sm text-slate-500">Verify student eco-challenges and track class environmental impact</p>
        </div>
        <Link to="/teacher/submissions">
          <Button>Review Pending ({stats.pending_submissions || 0})</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={CheckSquare} label="Pending Reviews" value={stats.pending_submissions || 0} color="amber" />
        <StatCard icon={Users} label="Active Students" value={stats.total_students || 0} color="emerald" />
        <StatCard icon={Target} label="Challenges Created" value={stats.challenges_created || 0} color="teal" />
        <StatCard icon={CheckCircle2} label="Approved This Week" value={stats.approved_this_week || 0} color="sky" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Submissions Breakdown">
          <div className="h-64">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {pieData.map((_, idx) => (
                      <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">No submissions yet.</div>
            )}
          </div>
        </Card>

        <Card title="Recent Student Submissions" className="lg:col-span-2" action={<Link to="/teacher/submissions" className="text-xs font-semibold text-emerald-600 hover:underline">Manage All</Link>}>
          <div className="space-y-3">
            {(data?.recent_submissions || []).map((s) => (
              <div key={s.id} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div>
                  <p className="font-semibold text-sm text-slate-800">{s.student_name} — {s.challenge_title}</p>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{s.description}</p>
                </div>
                <Badge color={s.status === 'approved' ? 'green' : s.status === 'pending' ? 'amber' : 'red'}>
                  {s.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
