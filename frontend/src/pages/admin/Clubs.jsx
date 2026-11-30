import React, { useEffect, useState } from 'react';
import { Plus, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { Button, Card, Modal, Spinner } from '../../components/ui';

export default function AdminClubs() {
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });

  const load = () => {
    setLoading(true);
    api.get('/admin/clubs')
      .then((res) => setClubs(res.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/clubs', form);
      toast.success('Eco Club created!');
      setOpen(false);
      setForm({ name: '', description: '' });
      load();
    } catch {
      toast.error('Failed to create club');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800">Eco Clubs</h1>
          <p className="text-sm text-slate-500">Organize student sustainability clubs and chapters</p>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> Create Club</Button>
      </div>

      {loading ? <Spinner /> : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {clubs.map((c) => (
            <Card key={c.id}>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-800">{c.name}</h3>
              <p className="text-xs text-slate-500 mt-1">{c.description}</p>
              <p className="text-xs font-semibold text-emerald-700 mt-3">{c.member_count} members · {c.institution_name}</p>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create Eco Club">
        <form onSubmit={handleCreate} className="space-y-3">
          <input required placeholder="Club Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border-slate-200 text-sm" />
          <textarea rows={3} placeholder="Club Mission & Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl border-slate-200 text-sm" />
          <Button type="submit" className="w-full">Create Club</Button>
        </form>
      </Modal>
    </div>
  );
}
