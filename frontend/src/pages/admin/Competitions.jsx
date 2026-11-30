import React, { useEffect, useState } from 'react';
import { Plus, Trophy } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { Badge, Button, Card, Modal, Spinner } from '../../components/ui';

export default function AdminCompetitions() {
  const [competitions, setCompetitions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
    type: 'individual',
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    status: 'active',
  });

  const load = () => {
    setLoading(true);
    api.get('/competitions')
      .then((res) => setCompetitions(res.data.data?.competitions || res.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/competitions', form);
      toast.success('Competition created!');
      setOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create competition');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800">Competitions Management</h1>
          <p className="text-sm text-slate-500">Schedule and monitor eco-competitions</p>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> New Competition</Button>
      </div>

      {loading ? <Spinner /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {competitions.map((c) => (
            <Card key={c.id}>
              <div className="flex items-center justify-between mb-2">
                <Badge color={c.status === 'active' ? 'green' : 'amber'}>{c.status}</Badge>
                <span className="text-xs text-slate-400 capitalize">{c.type?.replace('_', ' ')}</span>
              </div>
              <h3 className="font-bold text-slate-800 flex items-center gap-2"><Trophy className="w-4 h-4 text-amber-500" /> {c.name}</h3>
              <p className="text-xs text-slate-500 mt-1">{c.description}</p>
              <p className="text-xs text-slate-400 mt-3">{c.start_date?.slice(0, 10)} → {c.end_date?.slice(0, 10)}</p>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create Competition">
        <form onSubmit={handleCreate} className="space-y-3">
          <input required placeholder="Competition Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border-slate-200 text-sm" />
          <textarea rows={3} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl border-slate-200 text-sm" />
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full rounded-xl border-slate-200 text-sm">
            <option value="individual">Individual</option>
            <option value="team">Team</option>
            <option value="club">Club</option>
            <option value="inter_institution">Inter-Institution</option>
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="rounded-xl border-slate-200 text-sm" />
            <input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} className="rounded-xl border-slate-200 text-sm" />
          </div>
          <Button type="submit" className="w-full">Launch Competition</Button>
        </form>
      </Modal>
    </div>
  );
}
