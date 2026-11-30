import React, { useEffect, useState } from 'react';
import { Award, Lock, User } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../contexts/AuthContext';
import { Button, Card, ProgressBar, Spinner } from '../../components/ui';

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [badges, setBadges] = useState([]);
  const [name, setName] = useState(user?.name || '');
  const [gradeClass, setGradeClass] = useState(user?.grade_class || '');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setName(user?.name || '');
    setGradeClass(user?.grade_class || '');
    api.get('/points/badges')
      .then((res) => setBadges(res.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/users/${user.id}`, { name, grade_class: gradeClass });
      toast.success('Profile updated!');
      refreshUser();
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner fullPage />;

  const pointsInLevel = (user?.points_total || 0) % 200;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Card>
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center text-3xl font-extrabold">
            {user?.name?.charAt(0)?.toUpperCase() || <User />}
          </div>
          <div className="flex-1 w-full">
            <h1 className="text-2xl font-extrabold text-slate-800">{user?.name}</h1>
            <p className="text-sm text-slate-500">{user?.email} · Level {user?.level || 1}</p>
            <div className="mt-3 max-w-md">
              <ProgressBar value={pointsInLevel} max={200} label={`Level ${user?.level || 1} Progress (${pointsInLevel}/200 pts to next level)`} />
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Edit Profile">
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border-slate-200 text-sm focus:border-emerald-500 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Grade / Class</label>
              <input
                type="text"
                value={gradeClass}
                onChange={(e) => setGradeClass(e.target.value)}
                className="w-full rounded-xl border-slate-200 text-sm focus:border-emerald-500 focus:ring-emerald-500"
              />
            </div>
            <Button type="submit" loading={saving}>Save Changes</Button>
          </form>
        </Card>

        <Card title="Badges Collection">
          <div className="grid grid-cols-2 gap-3">
            {badges.map((b) => (
              <div
                key={b.id}
                className={`p-3 rounded-xl border text-xs ${
                  b.earned ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-100 opacity-60'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold text-slate-800">
                  {b.earned ? <Award className="w-4 h-4 text-emerald-600" /> : <Lock className="w-4 h-4 text-slate-400" />}
                  {b.name}
                </div>
                <p className="text-slate-500 mt-1">{b.description}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
