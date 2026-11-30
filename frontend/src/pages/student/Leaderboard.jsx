import React, { useEffect, useState } from 'react';
import { Trophy, Medal, Users, Building2, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { Badge, Button, Card, Spinner } from '../../components/ui';

export default function Leaderboard() {
  const [tab, setTab] = useState('individual');
  const [leaders, setLeaders] = useState([]);
  const [competitions, setCompetitions] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [lbRes, compRes, clubRes] = await Promise.all([
        api.get('/points/leaderboard'),
        api.get('/competitions'),
        api.get('/admin/clubs'),
      ]);
      setLeaders(lbRes.data.data || []);
      setCompetitions(compRes.data.data?.competitions || compRes.data.data || []);
      setClubs(clubRes.data.data || []);
    } catch {
      toast.error('Failed to load leaderboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const joinCompetition = async (id) => {
    try {
      await api.post(`/competitions/${id}/join`, {});
      toast.success('Joined competition! Compete green! 🏆');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not join competition');
    }
  };

  // Aggregate institution leaderboard from users
  const institutionRanks = Object.values(
    leaders.reduce((acc, u) => {
      const key = u.institution_name || 'Global';
      if (!acc[key]) acc[key] = { name: key, points: 0, members: 0 };
      acc[key].points += u.points_total || 0;
      acc[key].members += 1;
      return acc;
    }, {})
  ).sort((a, b) => b.points - a.points);

  if (loading) return <Spinner fullPage />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-800">Competitions & Leaderboards</h1>
        <p className="text-sm text-slate-500">Inter-school and inter-college rankings across individuals, clubs, and institutions</p>
      </div>

      {/* Scheduled Competitions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {competitions.map((comp) => (
          <Card key={comp.id} className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <Badge color={comp.status === 'active' ? 'green' : 'amber'}>{comp.status}</Badge>
                <span className="text-xs text-slate-400 capitalize">{comp.type?.replace('_', ' ')}</span>
              </div>
              <h3 className="font-bold text-slate-800">{comp.name}</h3>
              <p className="text-xs text-slate-500 mt-1">{comp.description}</p>
              <p className="text-xs text-slate-400 mt-3 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> {comp.start_date?.slice(0, 10)} → {comp.end_date?.slice(0, 10)}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">{comp.participant_count || 0} participants</span>
              <Button size="sm" onClick={() => joinCompetition(comp.id)}>Join</Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Leaderboard Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'individual', label: 'Individual', icon: Medal },
          { id: 'club', label: 'Eco Clubs', icon: Users },
          { id: 'institution', label: 'Institutions', icon: Building2 },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                tab === t.id ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'individual' && (
        <Card title="Top Eco Champions">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-400 uppercase border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Institution</th>
                  <th className="py-3 px-4">Level</th>
                  <th className="py-3 px-4">Streak</th>
                  <th className="py-3 px-4 text-right">Eco-Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaders.map((u, idx) => (
                  <tr key={u.id} className={u.is_current_user ? 'bg-emerald-50/70 font-semibold' : 'hover:bg-slate-50'}>
                    <td className="py-3 px-4">
                      {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                    </td>
                    <td className="py-3 px-4 text-slate-800">{u.name} {u.is_current_user && <Badge color="green">You</Badge>}</td>
                    <td className="py-3 px-4 text-slate-500">{u.institution_name || '—'}</td>
                    <td className="py-3 px-4">Lv.{u.level}</td>
                    <td className="py-3 px-4">🔥 {u.streak_days}d</td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-700">{u.points_total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'club' && (
        <Card title="Eco Clubs Directory">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {clubs.map((c) => (
              <div key={c.id} className="p-4 rounded-2xl border border-slate-100 bg-slate-50">
                <h4 className="font-bold text-slate-800">{c.name}</h4>
                <p className="text-xs text-slate-500 mt-1">{c.description}</p>
                <div className="mt-3 flex items-center justify-between text-xs text-emerald-700 font-semibold">
                  <span>{c.institution_name}</span>
                  <span>{c.member_count} members</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === 'institution' && (
        <Card title="Institution Leaderboard">
          <div className="space-y-3">
            {institutionRanks.map((inst, idx) => (
              <div key={inst.name} className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="font-extrabold text-lg text-emerald-700">#{idx + 1}</span>
                  <div>
                    <p className="font-bold text-slate-800">{inst.name}</p>
                    <p className="text-xs text-slate-500">{inst.members} active members</p>
                  </div>
                </div>
                <span className="font-extrabold text-emerald-700">{inst.points} pts</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
