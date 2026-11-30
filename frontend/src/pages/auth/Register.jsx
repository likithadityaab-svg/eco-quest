import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Leaf } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    join_code: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        password: form.password,
        join_code: form.join_code.trim().toUpperCase(),
      });
      toast.success('Account created! Welcome to EcoQuest 🌱');
      navigate('/student/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-teal-50 to-slate-50 p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-md border border-slate-100 p-8">
        <div className="flex items-center gap-2 text-emerald-700 mb-6">
          <Leaf className="w-6 h-6" />
          <span className="text-xl font-extrabold">EcoQuest</span>
        </div>

        <h2 className="text-2xl font-bold text-slate-800">Student Registration</h2>
        <p className="text-sm text-slate-500 mt-1">Enter your teacher&apos;s class join code to get started</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border-slate-200 text-sm focus:border-emerald-500 focus:ring-emerald-500"
              placeholder="Aarav Patel"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-xl border-slate-200 text-sm focus:border-emerald-500 focus:ring-emerald-500"
              placeholder="aarav@school.edu"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-xl border-slate-200 text-sm focus:border-emerald-500 focus:ring-emerald-500"
              placeholder="Min 6 characters"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Class Join Code</label>
            <input
              type="text"
              required
              value={form.join_code}
              onChange={(e) => setForm({ ...form, join_code: e.target.value.toUpperCase() })}
              className="w-full rounded-xl border-slate-200 text-sm uppercase tracking-wider font-mono focus:border-emerald-500 focus:ring-emerald-500"
              placeholder="e.g. ECO9A1"
            />
            <p className="text-[11px] text-slate-400 mt-1">Ask your teacher for your class join code (demo: ECO9A1).</p>
          </div>

          <Button type="submit" loading={loading} size="lg" className="w-full">
            Create Student Account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-emerald-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
