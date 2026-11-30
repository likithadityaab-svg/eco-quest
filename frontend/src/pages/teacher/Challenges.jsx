import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { Badge, Button, Card, Modal, Spinner } from '../../components/ui';

export default function TeacherChallenges() {
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Waste Management',
    difficulty: 'easy',
    type: 'daily',
    points_reward: 50,
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  });

  const load = () => {
    setLoading(true);
    api.get('/challenges')
      .then((res) => setChallenges(res.data.data?.challenges || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/challenges', form);
      toast.success('Challenge created!');
      setOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create challenge');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/challenges/${id}`);
      toast.success('Challenge deactivated');
      load();
    } catch {
      toast.error('Failed to deactivate challenge');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800">Manage Eco Challenges</h1>
          <p className="text-sm text-slate-500">Create daily, weekly, and monthly environmental tasks</p>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> New Challenge</Button>
      </div>

      {loading ? <Spinner /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {challenges.map((c) => (
            <Card key={c.id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Badge color="green" className="capitalize">{c.type}</Badge>
                  <span className="text-xs font-bold text-emerald-700">+{c.points_reward} pts</span>
                </div>
                <h3 className="font-bold text-slate-800">{c.title}</h3>
                <p className="text-xs text-slate-500 mt-1">{c.description}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-400">Ends {c.end_date?.slice(0, 10)}</span>
                <button onClick={() => handleDelete(c.id)} className="text-rose-500 hover:text-rose-700 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create Eco Challenge">
        <form onSubmit={handleCreate} className="space-y-3">
          <input required placeholder="Challenge Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-xl border-slate-200 text-sm" />
          <textarea required rows={3} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl border-slate-200 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="rounded-xl border-slate-200 text-sm">
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
            <input type="number" min={10} value={form.points_reward} onChange={(e) => setForm({ ...form, points_reward: parseInt(e.target.value) })} className="rounded-xl border-slate-200 text-sm" placeholder="Points" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="rounded-xl border-slate-200 text-sm" />
            <input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} className="rounded-xl border-slate-200 text-sm" />
          </div>
          <Button type="submit" className="w-full">Create Challenge</Button>
        </form>
      </Modal>
    </div>
  );
}
