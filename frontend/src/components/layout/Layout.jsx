import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Leaf, LayoutDashboard, BookOpen, Target, Trophy, Gift, User,
  CheckSquare, Users, Award, BarChart3, Building2, Bell, LogOut, Menu, X, ShieldCheck
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../api/axios';

const NAV_BY_ROLE = {
  student: [
    { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/student/lessons', label: 'Eco Lessons', icon: BookOpen },
    { to: '/student/challenges', label: 'Challenges', icon: Target },
    { to: '/student/leaderboard', label: 'Competitions & Ranks', icon: Trophy },
    { to: '/student/rewards', label: 'Rewards Store', icon: Gift },
    { to: '/student/profile', label: 'My Profile', icon: User },
  ],
  teacher: [
    { to: '/teacher/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/teacher/submissions', label: 'Verify Submissions', icon: CheckSquare },
    { to: '/teacher/challenges', label: 'Manage Challenges', icon: Target },
    { to: '/teacher/students', label: 'Students Progress', icon: Users },
    { to: '/student/profile', label: 'My Profile', icon: User },
  ],
  institution_admin: [
    { to: '/admin/dashboard', label: 'Impact Dashboard', icon: LayoutDashboard },
    { to: '/admin/users', label: 'Users & Roles', icon: Users },
    { to: '/admin/competitions', label: 'Competitions', icon: Trophy },
    { to: '/admin/clubs', label: 'Eco Clubs', icon: Award },
    { to: '/admin/rewards', label: 'Rewards & Redemptions', icon: Gift },
    { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  ],
  super_admin: [
    { to: '/superadmin/dashboard', label: 'Platform Overview', icon: LayoutDashboard },
    { to: '/superadmin/institutions', label: 'Institutions', icon: Building2 },
    { to: '/admin/users', label: 'All Users', icon: Users },
    { to: '/admin/competitions', label: 'Competitions', icon: Trophy },
    { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  ],
};

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const navItems = NAV_BY_ROLE[user?.role] || NAV_BY_ROLE.student;

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.data.notifications || []);
      setUnreadCount(res.data.data.unread_count || 0);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    } catch {
      // silent
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleLabels = {
    student: 'Student',
    teacher: 'Teacher',
    institution_admin: 'Institution Admin',
    super_admin: 'Super Admin',
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-gradient-to-b from-emerald-900 via-emerald-800 to-teal-900 text-white flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 flex items-center justify-between border-b border-emerald-700/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center">
              <Leaf className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h1 className="font-extrabold text-lg tracking-tight leading-none">EcoQuest</h1>
              <p className="text-[10px] text-emerald-300 tracking-wide mt-0.5">LEARN · ACT · COMPETE</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-emerald-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-white/15 text-white shadow-sm'
                      : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-emerald-700/60">
          <div className="flex items-center gap-3 mb-3 px-2">
            <div className="w-9 h-9 rounded-full bg-emerald-500 flex items-center justify-center font-bold text-sm">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{user?.name}</p>
              <p className="text-xs text-emerald-300 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                {roleLabels[user?.role] || user?.role}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-emerald-950/50 hover:bg-emerald-950 text-emerald-200 text-xs font-semibold transition"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200/80 px-4 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="hidden sm:inline-block text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
              🌱 {user?.institution_name || 'EcoQuest Global'}
            </span>
          </div>

          <div className="flex items-center gap-4">
            {user?.role === 'student' && (
              <div className="hidden sm:flex items-center gap-2 bg-amber-50 border border-amber-200/60 px-3 py-1 rounded-full text-xs font-bold text-amber-700">
                <span>⚡ {user?.points_total || 0} pts</span>
                <span className="text-amber-400">|</span>
                <span>Lv.{user?.level || 1}</span>
              </div>
            )}

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative p-2 rounded-xl hover:bg-slate-100 text-slate-600 transition"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-800">Notifications</span>
                    {unreadCount > 0 && (
                      <button onClick={markAllRead} className="text-xs text-emerald-600 font-semibold hover:underline">
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-slate-400 text-center">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className={`p-3.5 text-xs ${n.is_read ? 'bg-white' : 'bg-emerald-50/50'}`}>
                          <p className="font-semibold text-slate-800">{n.title}</p>
                          <p className="text-slate-500 mt-0.5">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
