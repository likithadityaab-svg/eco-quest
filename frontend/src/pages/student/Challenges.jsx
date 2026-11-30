import React, { useEffect, useState } from 'react';
import { Camera, Calendar, Upload, CheckCircle2, Clock, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { Badge, Button, Card, Modal, Spinner } from '../../components/ui';

export default function Challenges() {
  const [challenges, setChallenges] = useState([]);
  const [type, setType] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchChallenges = async () => {
    setLoading(true);
    try {
      const params = type ? { type } : {};
      const res = await api.get('/challenges', { params });
      setChallenges(res.data.data.challenges || []);
    } catch {
      toast.error('Failed to load challenges');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChallenges();
  }, [type]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('description', description);
      if (photo) formData.append('photo', photo);

      await api.post(`/challenges/${selected.id}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Challenge submitted for teacher verification! 🌿');
      setSelected(null);
      setDescription('');
      setPhoto(null);
      fetchChallenges();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const statusBadge = (status) => {
    if (status === 'approved') return <Badge color="green"><CheckCircle2 className="w-3 h-3 mr-1" /> Approved</Badge>;
    if (status === 'pending') return <Badge color="amber"><Clock className="w-3 h-3 mr-1" /> Pending Review</Badge>;
    if (status === 'rejected') return <Badge color="red"><XCircle className="w-3 h-3 mr-1" /> Rejected</Badge>;
    return <Badge color="slate">Not Submitted</Badge>;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-800">Real-World Eco Challenges</h1>
        <p className="text-sm text-slate-500">Complete daily, weekly, and monthly green tasks. Points are awarded after teacher verification.</p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: 'All Challenges', value: '' },
          { label: '☀️ Daily', value: 'daily' },
          { label: '📅 Weekly', value: 'weekly' },
          { label: '🗓️ Monthly', value: 'monthly' },
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => setType(tab.value)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              type === tab.value
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {challenges.map((c) => (
            <Card key={c.id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Badge color="blue" className="capitalize">{c.type}</Badge>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                    +{c.points_reward} pts
                  </span>
                </div>
                <h3 className="font-bold text-lg text-slate-800">{c.title}</h3>
                <p className="text-sm text-slate-500 mt-2">{c.description}</p>
                <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Ends {c.end_date?.slice(0, 10)}</span>
                  {c.requires_photo ? (
                    <span className="flex items-center gap-1 text-teal-600"><Camera className="w-3.5 h-3.5" /> Photo Proof</span>
                  ) : null}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                {statusBadge(c.my_submission_status)}
                {(!c.my_submission_status || c.my_submission_status === 'rejected') && (
                  <Button size="sm" onClick={() => setSelected(c)}>
                    Submit Proof
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Submission Modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={`Submit: ${selected?.title}`}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-xs text-slate-500 bg-emerald-50 p-3 rounded-xl">
            Reward: <strong>+{selected?.points_reward} Eco-Points</strong> (awarded once a teacher approves your evidence).
          </p>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Describe what you did</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain your eco-friendly action..."
              className="w-full rounded-xl border-slate-200 text-sm focus:border-emerald-500 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Upload Photo Evidence</label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-xl p-6 cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/30 transition">
              <Upload className="w-6 h-6 text-emerald-600 mb-2" />
              <span className="text-xs font-medium text-slate-600">
                {photo ? photo.name : 'Click to select an image (JPG, PNG, WEBP)'}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setPhoto(e.target.files?.[0] || null)}
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
            <Button type="submit" loading={submitting}>Submit for Verification</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
