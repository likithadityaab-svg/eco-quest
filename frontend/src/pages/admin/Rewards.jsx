import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { Badge, Button, Card, Modal, Spinner } from '../../components/ui';

export default function AdminRewards() {
  const [data, setData] = useState({ rewards: [], redemptions: [] });
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', points_cost: 200, quantity_available: 30, category: 'Merchandise' });

  const load = () => {
    setLoading(true);
    api.get('/admin/rewards')
      .then((res) => setData(res.data.data || { rewards: [], redemptions: [] }))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/rewards', form);
      toast.success('Reward added!');
      setOpen(false);
      load();
    } catch {
      toast.error('Failed to add reward');
    }
  };

  const updateRedemption = async (id, status) => {
    try {
      await api.put(`/admin/redemptions/${id}`, { status });
      toast.success(`Redemption ${status}`);
      load();
    } catch {
      toast.error('Failed to update redemption');
    }
  };

  if (loading) return <Spinner fullPage />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800">Rewards & Redemptions</h1>
          <p className="text-sm text-slate-500">Manage reward catalog and fulfill student redemptions</p>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> Add Reward</Button>
      </div>

      <Card title="Rewards Catalog">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {data.rewards.map((r) => (
            <div key={r.id} className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex justify-between text-xs mb-1">
                <Badge color="green">{r.category}</Badge>
                <span className="font-bold text-emerald-700">{r.points_cost} pts</span>
              </div>
              <h4 className="font-bold text-slate-800">{r.name}</h4>
              <p className="text-xs text-slate-500 mt-1">{r.description}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Recent Redemption Requests">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-400 uppercase border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Reward</th>
                <th className="py-3 px-4">Points</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.redemptions.map((red) => (
                <tr key={red.id}>
                  <td className="py-3 px-4 font-semibold">{red.user_name}</td>
                  <td className="py-3 px-4">{red.reward_name}</td>
                  <td className="py-3 px-4">{red.points_spent}</td>
                  <td className="py-3 px-4"><Badge color={red.status === 'approved' ? 'green' : red.status === 'pending' ? 'amber' : 'red'}>{red.status}</Badge></td>
                  <td className="py-3 px-4 text-right space-x-2">
                    {red.status === 'pending' && (
                      <>
                        <Button size="sm" onClick={() => updateRedemption(red.id, 'approved')}>Approve</Button>
                        <Button size="sm" variant="danger" onClick={() => updateRedemption(red.id, 'rejected')}>Reject</Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {data.redemptions.length === 0 && (
                <tr><td colSpan={5} className="py-8 text-center text-slate-400 text-xs">No redemption requests yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Add New Reward">
        <form onSubmit={handleCreate} className="space-y-3">
          <input required placeholder="Reward Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border-slate-200 text-sm" />
          <textarea rows={2} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl border-slate-200 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" placeholder="Points Cost" value={form.points_cost} onChange={(e) => setForm({ ...form, points_cost: e.target.value })} className="rounded-xl border-slate-200 text-sm" />
            <input type="number" placeholder="Quantity" value={form.quantity_available} onChange={(e) => setForm({ ...form, quantity_available: e.target.value })} className="rounded-xl border-slate-200 text-sm" />
          </div>
          <Button type="submit" className="w-full">Save Reward</Button>
        </form>
      </Modal>
    </div>
  );
}
