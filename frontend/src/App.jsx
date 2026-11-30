import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { Spinner } from './components/ui';
import Layout from './components/layout/Layout';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

import StudentDashboard from './pages/student/Dashboard';
import Lessons from './pages/student/Lessons';
import LessonDetail from './pages/student/LessonDetail';
import Quiz from './pages/student/Quiz';
import Challenges from './pages/student/Challenges';
import Leaderboard from './pages/student/Leaderboard';
import Rewards from './pages/student/Rewards';
import Profile from './pages/student/Profile';

import TeacherDashboard from './pages/teacher/Dashboard';
import TeacherSubmissions from './pages/teacher/Submissions';
import TeacherChallenges from './pages/teacher/Challenges';
import TeacherStudents from './pages/teacher/Students';

import AdminDashboard from './pages/admin/Dashboard';
import AdminUsers from './pages/admin/Users';
import AdminCompetitions from './pages/admin/Competitions';
import AdminClubs from './pages/admin/Clubs';
import AdminRewards from './pages/admin/Rewards';
import AdminReports from './pages/admin/Reports';

import SuperAdminDashboard from './pages/superadmin/Dashboard';
import SuperAdminInstitutions from './pages/superadmin/Institutions';

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <Spinner fullPage />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return <Layout>{children}</Layout>;
}

function RoleRedirect() {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <Spinner fullPage />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user.role === 'teacher') return <Navigate to="/teacher/dashboard" replace />;
  if (user.role === 'institution_admin') return <Navigate to="/admin/dashboard" replace />;
  if (user.role === 'super_admin') return <Navigate to="/superadmin/dashboard" replace />;
  return <Navigate to="/student/dashboard" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<RoleRedirect />} />

      {/* Student Routes */}
      <Route path="/student/dashboard" element={<ProtectedRoute allowedRoles={['student']}><StudentDashboard /></ProtectedRoute>} />
      <Route path="/student/lessons" element={<ProtectedRoute allowedRoles={['student']}><Lessons /></ProtectedRoute>} />
      <Route path="/student/lessons/:id" element={<ProtectedRoute allowedRoles={['student']}><LessonDetail /></ProtectedRoute>} />
      <Route path="/student/quiz/:lessonId" element={<ProtectedRoute allowedRoles={['student']}><Quiz /></ProtectedRoute>} />
      <Route path="/student/challenges" element={<ProtectedRoute allowedRoles={['student']}><Challenges /></ProtectedRoute>} />
      <Route path="/student/leaderboard" element={<ProtectedRoute allowedRoles={['student']}><Leaderboard /></ProtectedRoute>} />
      <Route path="/student/rewards" element={<ProtectedRoute allowedRoles={['student']}><Rewards /></ProtectedRoute>} />
      <Route path="/student/profile" element={<ProtectedRoute allowedRoles={['student', 'teacher', 'institution_admin', 'super_admin']}><Profile /></ProtectedRoute>} />

      {/* Teacher Routes */}
      <Route path="/teacher/dashboard" element={<ProtectedRoute allowedRoles={['teacher', 'institution_admin', 'super_admin']}><TeacherDashboard /></ProtectedRoute>} />
      <Route path="/teacher/submissions" element={<ProtectedRoute allowedRoles={['teacher', 'institution_admin', 'super_admin']}><TeacherSubmissions /></ProtectedRoute>} />
      <Route path="/teacher/challenges" element={<ProtectedRoute allowedRoles={['teacher', 'institution_admin', 'super_admin']}><TeacherChallenges /></ProtectedRoute>} />
      <Route path="/teacher/students" element={<ProtectedRoute allowedRoles={['teacher', 'institution_admin', 'super_admin']}><TeacherStudents /></ProtectedRoute>} />

      {/* Institution Admin Routes */}
      <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['institution_admin', 'super_admin']}><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['institution_admin', 'super_admin']}><AdminUsers /></ProtectedRoute>} />
      <Route path="/admin/competitions" element={<ProtectedRoute allowedRoles={['institution_admin', 'super_admin']}><AdminCompetitions /></ProtectedRoute>} />
      <Route path="/admin/clubs" element={<ProtectedRoute allowedRoles={['institution_admin', 'super_admin']}><AdminClubs /></ProtectedRoute>} />
      <Route path="/admin/rewards" element={<ProtectedRoute allowedRoles={['institution_admin', 'super_admin']}><AdminRewards /></ProtectedRoute>} />
      <Route path="/admin/reports" element={<ProtectedRoute allowedRoles={['institution_admin', 'super_admin']}><AdminReports /></ProtectedRoute>} />

      {/* Super Admin Routes */}
      <Route path="/superadmin/dashboard" element={<ProtectedRoute allowedRoles={['super_admin']}><SuperAdminDashboard /></ProtectedRoute>} />
      <Route path="/superadmin/institutions" element={<ProtectedRoute allowedRoles={['super_admin']}><SuperAdminInstitutions /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
