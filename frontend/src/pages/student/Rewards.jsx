import React, { useEffect, useState } from 'react';
import { Gift, Zap, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../contexts/AuthContext';
import { Badge, Button, Card, Spinner } from '../../components/ui';

export default function Rewards() {
  const { user, refreshUser } = useAuth();
  const [rewards, setRewards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [redeeming, setRedeeming] = useState(null);

  const loadRewards = () => {
    setLoading(true);
    api.get('/points/rewards')
      .then((res) => setRewards(res.data.data?.rewards || res.data.data || []))
      .catch(() => toast.error('Failed to load rewards'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRewards();
  }, []);

  const handleRedeem = async (reward) => {
    setRedeeming(reward.id);
    try {
      await api.post(`/points/rewards/${reward.id}/redeem`);
      toast.success(`Redeemed "${reward.name}"! 🎉`);
      refreshUser();
      loadRewards();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Redemption failed');
    } finally {
      setRedeeming(null);
    }
  };

  if (loading) return <Spinner fullPage />;

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-emerald-700 to-teal-600 rounded-3xl p-6 text-white flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold">Eco Rewards Store</h1>
          <p className="text-emerald-100 text-sm">Redeem your hard-earned Eco-Points for sustainable gear & certificates</p>
        </div>
        <div className="bg-white/15 px-5 py-3 rounded-2xl text-right">
          <p className="text-xs text-emerald-100">Available Balance</p>
          <p className="text-2xl font-extrabold flex items-center gap-1 justify-end">
            <Zap className="w-5 h-5 text-amber-300" /> {user?.points_total || 0} pts
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {rewards.map((r) => {
          const canAfford = (user?.points_total || 0) >= r.points_cost;
          return (
            <Card key={r.id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <Badge color="green">{r.category || 'Eco Gear'}</Badge>
                  <span className="text-xs text-slate-400">{r.quantity_available} left</span>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                  <Gift className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-slate-800 text-lg">{r.name}</h3>
                <p className="text-sm text-slate-500 mt-1">{r.description}</p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="font-extrabold text-emerald-700">{r.points_cost} pts</span>
                <Button
                  size="sm"
                  disabled={!canAfford || r.quantity_available === 0}
                  loading={redeeming === r.id}
                  onClick={() => handleRedeem(r)}
                >
                  {canAfford ? <><CheckCircle2 className="w-4 h-4" /> Redeem</> : 'Need more pts'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
