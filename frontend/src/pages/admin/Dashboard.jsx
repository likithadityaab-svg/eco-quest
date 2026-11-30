import React, { useEffect, useState } from 'react';
import { Users, Zap, BookOpen, CheckCircle2, Trophy, GraduationCap } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line } from 'recharts';
import api from '../../api/axios';
import { StatCard, Card, Spinner } from '../../components/ui';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/institution')
      .then((res) => setData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner fullPage />;
  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-800">Environmental Impact Dashboard</h1>
        <p className="text-sm text-slate-500">Institution-level progress, verified actions, and participation analytics</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard icon={Users} label="Total Students" value={stats.total_students || 0} color="emerald" />
        <StatCard icon={GraduationCap} label="Teachers" value={stats.total_teachers || 0} color="teal" />
        <StatCard icon={Zap} label="Total Eco-Points" value={stats.total_points || 0} color="amber" />
        <StatCard icon={BookOpen} label="Lessons Completed" value={stats.lessons_completed || 0} color="sky" />
        <StatCard icon={CheckCircle2} label="Verified Challenges" value={stats.challenges_approved || 0} color="emerald" />
        <StatCard icon={Trophy} label="Active Competitions" value={stats.active_competitions || 0} color="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Top Students by Eco-Points">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.top_students || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="points_total" name="Points" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="14-Day Eco Activity Trend">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data?.activity_trend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="points" name="Points Earned" stroke="#0d9488" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
