import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Leaf, Mail, Lock, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('student@ecoquest.com');
  const [password, setPassword] = useState('password123');
  const [loading, setLoading] = useState(false);

  const redirectByRole = (role) => {
    if (role === 'teacher') return navigate('/teacher/dashboard');
    if (role === 'institution_admin') return navigate('/admin/dashboard');
    if (role === 'super_admin') return navigate('/superadmin/dashboard');
    return navigate('/student/dashboard');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name}!`);
      redirectByRole(user.role);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('password123');
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
      {/* Left Eco Branding */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-800 text-white relative overflow-hidden">
        <div className="flex items-center gap-3 z-10">
          <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
            <Leaf className="w-6 h-6 text-emerald-200" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight">EcoQuest</span>
        </div>

        <div className="z-10 max-w-md">
          <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-300/30 text-xs font-semibold text-emerald-200 mb-4">
            🌍 Sustainability Gamified
          </span>
          <h2 className="text-4xl font-extrabold leading-tight">
            Learn Green.<br />Act Green.<br />Compete Green.
          </h2>
          <p className="mt-4 text-emerald-100/90 text-base leading-relaxed">
            Interactive environmental lessons, verified real-world eco challenges, points, badges, and inter-school competitions.
          </p>
        </div>

        <div className="z-10 text-xs text-emerald-200/80">
          © 2026 EcoQuest Platform · Schools & Colleges Sustainability Hub
        </div>
      </div>

      {/* Right Form */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-sm border border-slate-100 p-8">
          <div className="lg:hidden flex items-center gap-2 mb-6 text-emerald-700">
            <Leaf className="w-6 h-6" />
            <span className="text-xl font-extrabold">EcoQuest</span>
          </div>

          <h3 className="text-2xl font-bold text-slate-800">Sign in to your account</h3>
          <p className="text-sm text-slate-500 mt-1">Continue your green journey</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border-slate-200 text-sm focus:border-emerald-500 focus:ring-emerald-500"
                  placeholder="you@school.edu"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border-slate-200 text-sm focus:border-emerald-500 focus:ring-emerald-500"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <Button type="submit" loading={loading} className="w-full py-2.5">
              Sign In <ArrowRight className="w-4 h-4" />
            </Button>
          </form>

          {/* Demo Role Switcher */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500 mb-2.5">Quick Demo Accounts (password: password123)</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: '🎓 Student', email: 'student@ecoquest.com' },
                { label: '👩‍🏫 Teacher', email: 'teacher@ecoquest.com' },
                { label: '🏫 Inst Admin', email: 'admin@ecoquest.com' },
                { label: '🛡️ Super Admin', email: 'superadmin@ecoquest.com' },
              ].map((d) => (
                <button
                  key={d.email}
                  type="button"
                  onClick={() => quickFill(d.email)}
                  className="text-xs py-2 px-3 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-medium text-left transition"
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-sm text-slate-500 mt-6">
            New to EcoQuest?{' '}
            <Link to="/register" className="text-emerald-600 font-semibold hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
