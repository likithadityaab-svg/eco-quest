import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { Badge, Button, Card, Modal, Spinner } from '../../components/ui';

export default function TeacherSubmissions() {
  const [submissions, setSubmissions] = useState([]);
  const [filter, setFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [reviewing, setReviewing] = useState(null);
  const [note, setNote] = useState('');
  const [processing, setProcessing] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const endpoint = filter === 'pending' ? '/challenges/submissions/pending' : '/challenges/submissions/all';
      const res = await api.get(endpoint, { params: filter !== 'pending' && filter ? { status: filter } : {} });
      setSubmissions(res.data.data?.submissions || res.data.data || []);
    } catch {
      toast.error('Failed to load submissions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filter]);

  const handleReview = async (status) => {
    if (!reviewing) return;
    setProcessing(true);
    try {
      await api.put(`/challenges/submissions/${reviewing.id}/review`, { status, review_note: note });
      toast.success(status === 'approved' ? 'Approved & Eco-Points awarded! 🌿' : 'Submission rejected.');
      setReviewing(null);
      setNote('');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Review failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800">Verify Challenge Submissions</h1>
          <p className="text-sm text-slate-500">Points are awarded only after you approve student evidence</p>
        </div>
        <div className="flex gap-2">
          {['pending', 'approved', 'rejected', ''].map((st) => (
            <button
              key={st || 'all'}
              onClick={() => setFilter(st)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize ${
                filter === st ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {st || 'All'}
            </button>
          ))}
        </div>
      </div>

      <Card>
        {loading ? (
          <Spinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-400 uppercase border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Challenge</th>
                  <th className="py-3 px-4">Evidence</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submissions.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-semibold text-slate-800">{s.student_name}</td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-700">{s.challenge_title}</p>
                      <p className="text-xs text-emerald-600">+{s.points_reward} pts</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 max-w-xs truncate">{s.description}</td>
                    <td className="py-3 px-4">
                      <Badge color={s.status === 'approved' ? 'green' : s.status === 'pending' ? 'amber' : 'red'}>
                        {s.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button size="sm" variant="outline" onClick={() => setReviewing(s)}>
                        <Eye className="w-3.5 h-3.5" /> Review
                      </Button>
                    </td>
                  </tr>
                ))}
                {submissions.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-400 text-sm">No submissions found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={!!reviewing} onClose={() => setReviewing(null)} title="Review Student Evidence">
        {reviewing && (
          <div className="space-y-4">
            <div className="bg-slate-50 p-4 rounded-xl text-sm">
              <p><strong>Student:</strong> {reviewing.student_name}</p>
              <p><strong>Challenge:</strong> {reviewing.challenge_title} (+{reviewing.points_reward} pts)</p>
              <p className="mt-2 text-slate-600">{reviewing.description}</p>
            </div>
            {reviewing.photo_url && (
              <img src={reviewing.photo_url} alt="Submission evidence" className="w-full max-h-64 object-cover rounded-xl border border-slate-200" />
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Review Feedback Note</label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional feedback for student..."
                className="w-full rounded-xl border-slate-200 text-sm"
              />
            </div>
            {reviewing.status === 'pending' && (
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="danger" loading={processing} onClick={() => handleReview('rejected')}>
                  <XCircle className="w-4 h-4" /> Reject
                </Button>
                <Button loading={processing} onClick={() => handleReview('approved')}>
                  <CheckCircle2 className="w-4 h-4" /> Approve & Award Points
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
