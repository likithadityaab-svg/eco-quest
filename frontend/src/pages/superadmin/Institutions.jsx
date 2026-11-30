import React, { useEffect, useState } from 'react';
import { Plus, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { Badge, Button, Card, Modal, Spinner } from '../../components/ui';

export default function SuperAdminInstitutions() {
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'school', city: '', state: '', country: 'India' });

  const load = () => {
    setLoading(true);
    api.get('/admin/institutions')
      .then((res) => setInstitutions(res.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/institutions', form);
      toast.success('Institution registered!');
      setOpen(false);
      setForm({ name: '', type: 'school', city: '', state: '', country: 'India' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add institution');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800">Institutions Directory</h1>
          <p className="text-sm text-slate-500">Onboard and monitor schools and colleges</p>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> Add Institution</Button>
      </div>

      {loading ? <Spinner /> : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {institutions.map((i) => (
            <Card key={i.id}>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <Badge color="blue" className="capitalize">{i.type}</Badge>
              </div>
              <h3 className="font-bold text-slate-800">{i.name}</h3>
              <p className="text-xs text-slate-500 mt-1">{i.city}, {i.state}, {i.country}</p>
              <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between text-xs font-semibold">
                <span className="text-slate-500">{i.users_count} users</span>
                <span className="text-emerald-700">{i.total_points} pts</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Register Institution">
        <form onSubmit={handleCreate} className="space-y-3">
          <input required placeholder="Institution Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border-slate-200 text-sm" />
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full rounded-xl border-slate-200 text-sm">
            <option value="school">School</option>
            <option value="college">College</option>
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="rounded-xl border-slate-200 text-sm" />
            <input required placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="rounded-xl border-slate-200 text-sm" />
          </div>
          <Button type="submit" className="w-full">Register Institution</Button>
        </form>
      </Modal>
    </div>
  );
}
