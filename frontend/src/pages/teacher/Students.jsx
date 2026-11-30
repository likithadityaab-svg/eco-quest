import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import { Card, Spinner } from '../../components/ui';

export default function TeacherStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/admin/reports/summary')
      .then((res) => setStudents(res.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = students.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.grade_class || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800">Students Progress</h1>
          <p className="text-sm text-slate-500">Monitor lessons completed, verified challenges, and eco-points</p>
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by name or class..."
          className="rounded-xl border-slate-200 text-sm w-full sm:w-64"
        />
      </div>

      <Card>
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-400 uppercase border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Class</th>
                  <th className="py-3 px-4">Lessons</th>
                  <th className="py-3 px-4">Challenges</th>
                  <th className="py-3 px-4">Streak</th>
                  <th className="py-3 px-4 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-semibold text-slate-800">{s.name}</td>
                    <td className="py-3 px-4 text-slate-500">{s.grade_class || '—'}</td>
                    <td className="py-3 px-4">{s.lessons_completed}</td>
                    <td className="py-3 px-4">{s.challenges_approved}</td>
                    <td className="py-3 px-4">🔥 {s.streak_days}d</td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-700">{s.points_total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
