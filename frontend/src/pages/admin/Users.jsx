import React, { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { Badge, Button, Card, Modal, Spinner } from '../../components/ui';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: 'password123', role: 'student', grade_class: '' });

  const load = () => {
    setLoading(true);
    api.get('/admin/users', { params: roleFilter ? { role: roleFilter } : {} })
      .then((res) => setUsers(res.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [roleFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/users', form);
      toast.success('User created!');
      setOpen(false);
      setForm({ name: '', email: '', password: 'password123', role: 'student', grade_class: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add user');
    }
  };

  const toggleActive = async (u) => {
    try {
      await api.put(`/admin/users/${u.id}/role`, { is_active: !u.is_active });
      toast.success('User status updated');
      load();
    } catch {
      toast.error('Failed to update user');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800">User Management</h1>
          <p className="text-sm text-slate-500">Manage students, teachers, and roles</p>
        </div>
        <div className="flex gap-3">
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="rounded-xl border-slate-200 text-sm">
            <option value="">All Roles</option>
            <option value="student">Students</option>
            <option value="teacher">Teachers</option>
            <option value="institution_admin">Admins</option>
          </select>
          <Button onClick={() => setOpen(true)}><UserPlus className="w-4 h-4" /> Add User</Button>
        </div>
      </div>

      <Card>
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-400 uppercase border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Points</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 px-4 font-semibold text-slate-800">{u.name}</td>
                    <td className="py-3 px-4 text-slate-500">{u.email}</td>
                    <td className="py-3 px-4 capitalize"><Badge color="blue">{u.role.replace('_', ' ')}</Badge></td>
                    <td className="py-3 px-4 font-bold text-emerald-700">{u.points_total}</td>
                    <td className="py-3 px-4"><Badge color={u.is_active ? 'green' : 'red'}>{u.is_active ? 'Active' : 'Inactive'}</Badge></td>
                    <td className="py-3 px-4 text-right">
                      <Button size="sm" variant="outline" onClick={() => toggleActive(u)}>
                        {u.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Add User">
        <form onSubmit={handleCreate} className="space-y-3">
          <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border-slate-200 text-sm" />
          <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border-slate-200 text-sm" />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full rounded-xl border-slate-200 text-sm">
            <option value="student">Student</option>
            <option value="teacher">Teacher</option>
            <option value="institution_admin">Institution Admin</option>
          </select>
          <input placeholder="Grade / Class (optional)" value={form.grade_class} onChange={(e) => setForm({ ...form, grade_class: e.target.value })} className="w-full rounded-xl border-slate-200 text-sm" />
          <Button type="submit" className="w-full">Create User</Button>
        </form>
      </Modal>
    </div>
  );
}
