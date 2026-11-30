import React, { useEffect, useState } from 'react';
import { Building2, Users, Zap, CheckCircle2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import api from '../../api/axios';
import { StatCard, Card, Spinner } from '../../components/ui';

export default function SuperAdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/super-admin')
      .then((res) => setData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner fullPage />;
  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-800">Super Admin Platform Overview</h1>
        <p className="text-sm text-slate-500">Global sustainability metrics across all participating schools & colleges</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Building2} label="Institutions" value={stats.total_institutions || 0} color="emerald" />
        <StatCard icon={Users} label="Total Users" value={stats.total_users || 0} color="teal" />
        <StatCard icon={Zap} label="Platform Eco-Points" value={stats.total_points || 0} color="amber" />
        <StatCard icon={CheckCircle2} label="Verified Actions" value={stats.total_challenges_approved || 0} color="sky" />
      </div>

      <Card title="Eco-Points by Institution">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.institution_stats || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="total_points" name="Total Points" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
