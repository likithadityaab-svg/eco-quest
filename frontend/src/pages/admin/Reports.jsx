import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import api from '../../api/axios';
import { Button, Card, Spinner } from '../../components/ui';

export default function AdminReports() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/reports/summary')
      .then((res) => setRows(res.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const exportCsv = () => {
    const header = 'Name,Email,Class,Points,Level,Streak,Lessons Completed,Challenges Approved\n';
    const body = rows
      .map((r) => `"${r.name}","${r.email}","${r.grade_class || ''}",${r.points_total},${r.level},${r.streak_days},${r.lessons_completed},${r.challenges_approved}`)
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ecoquest-impact-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800">Participation & Impact Reports</h1>
          <p className="text-sm text-slate-500">Export student sustainability participation metrics</p>
        </div>
        <Button onClick={exportCsv}><Download className="w-4 h-4" /> Export CSV</Button>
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
                  <th className="py-3 px-4">Level</th>
                  <th className="py-3 px-4 text-right">Total Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-4 font-semibold">{r.name}</td>
                    <td className="py-3 px-4 text-slate-500">{r.grade_class || '—'}</td>
                    <td className="py-3 px-4">{r.lessons_completed}</td>
                    <td className="py-3 px-4">{r.challenges_approved}</td>
                    <td className="py-3 px-4">Lv.{r.level}</td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-700">{r.points_total}</td>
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
