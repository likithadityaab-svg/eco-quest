import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, CheckCircle2, Puzzle, Search, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { Badge, Button, Card, Modal, Spinner } from '../../components/ui';

const PUZZLE_PAIRS = [
  { term: 'Composting', match: 'Turns food scraps into rich soil' },
  { term: 'Photovoltaic', match: 'Converts sunlight into electricity' },
  { term: 'Biodiversity', match: 'Variety of all life in an ecosystem' },
  { term: 'Carbon Footprint', match: 'Total greenhouse gases emitted' },
];

export default function Lessons() {
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [puzzleOpen, setPuzzleOpen] = useState(false);
  const [selectedTerm, setSelectedTerm] = useState(null);
  const [matched, setMatched] = useState([]);

  const fetchLessons = async () => {
    setLoading(true);
    try {
      const params = {};
      if (category) params.category = category;
      if (difficulty) params.difficulty = difficulty;
      const res = await api.get('/lessons', { params });
      setLessons(res.data.data.lessons || res.data.data || []);
    } catch {
      toast.error('Failed to load lessons');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLessons();
  }, [category, difficulty]);

  const filtered = lessons.filter(
    (l) =>
      l.title.toLowerCase().includes(search.toLowerCase()) ||
      l.description.toLowerCase().includes(search.toLowerCase())
  );

  const handleMatchAttempt = (matchText) => {
    if (!selectedTerm) return toast('Select a term on the left first!');
    const pair = PUZZLE_PAIRS.find((p) => p.term === selectedTerm);
    if (pair && pair.match === matchText) {
      const next = [...matched, selectedTerm];
      setMatched(next);
      setSelectedTerm(null);
      toast.success(`Matched: ${selectedTerm}!`);
      if (next.length === PUZZLE_PAIRS.length) {
        toast.success('🎉 Eco Puzzle Solved! Great environmental knowledge!');
      }
    } else {
      toast.error('Not quite — try another match!');
    }
  };

  const diffColor = { beginner: 'green', intermediate: 'amber', advanced: 'purple' };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800">Interactive Eco Lessons</h1>
          <p className="text-sm text-slate-500">Learn sustainability concepts, take quizzes, and earn Eco-Points</p>
        </div>
        <Button variant="secondary" onClick={() => { setMatched([]); setSelectedTerm(null); setPuzzleOpen(true); }}>
          <Puzzle className="w-4 h-4" /> Play Eco Match Puzzle
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lessons..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border-slate-200 text-sm focus:border-emerald-500 focus:ring-emerald-500"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border-slate-200 text-sm focus:border-emerald-500 focus:ring-emerald-500"
          >
            <option value="">All Categories</option>
            <option value="Climate Change">Climate Change</option>
            <option value="Biodiversity">Biodiversity</option>
            <option value="Waste Management">Waste Management</option>
            <option value="Water Conservation">Water Conservation</option>
            <option value="Renewable Energy">Renewable Energy</option>
          </select>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="rounded-xl border-slate-200 text-sm focus:border-emerald-500 focus:ring-emerald-500"
          >
            <option value="">All Difficulty Levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
      </Card>

      {loading ? (
        <Spinner />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((lesson) => (
            <div key={lesson.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition">
              <div className="h-28 bg-gradient-to-br from-emerald-600 to-teal-500 p-5 flex items-end justify-between text-white">
                <span className="text-xs font-semibold bg-white/20 px-2.5 py-1 rounded-full">{lesson.category}</span>
                <span className="text-xs font-bold bg-amber-400 text-amber-950 px-2.5 py-1 rounded-full">
                  +{lesson.points_reward} pts
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Badge color={diffColor[lesson.difficulty] || 'green'}>{lesson.difficulty}</Badge>
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {lesson.duration_minutes} min
                  </span>
                </div>
                <h3 className="font-bold text-slate-800 text-lg">{lesson.title}</h3>
                <p className="text-sm text-slate-500 mt-1.5 line-clamp-2 flex-1">{lesson.description}</p>

                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                  {lesson.progress_status === 'completed' ? (
                    <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Completed
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <BookOpen className="w-4 h-4" /> {lesson.progress_status === 'in_progress' ? 'In Progress' : 'Not Started'}
                    </span>
                  )}
                  <Link to={`/student/lessons/${lesson.id}`}>
                    <Button size="sm" variant={lesson.progress_status === 'completed' ? 'outline' : 'primary'}>
                      {lesson.progress_status === 'completed' ? 'Review' : 'Start Lesson'}
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Interactive Eco Puzzle Modal */}
      <Modal open={puzzleOpen} onClose={() => setPuzzleOpen(false)} title="🧩 Eco Term Match Puzzle" maxWidth="max-w-2xl">
        <p className="text-sm text-slate-500 mb-4">Click a green term on the left, then click its matching definition on the right.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2.5">
            {PUZZLE_PAIRS.map((p) => {
              const isDone = matched.includes(p.term);
              return (
                <button
                  key={p.term}
                  disabled={isDone}
                  onClick={() => setSelectedTerm(p.term)}
                  className={`w-full text-left p-3 rounded-xl border text-sm font-semibold transition ${
                    isDone
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700 opacity-70'
                      : selectedTerm === p.term
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white border-slate-200 hover:border-emerald-400'
                  }`}
                >
                  {isDone ? `✅ ${p.term}` : p.term}
                </button>
              );
            })}
          </div>
          <div className="space-y-2.5">
            {[...PUZZLE_PAIRS].reverse().map((p) => {
              const isDone = matched.includes(p.term);
              return (
                <button
                  key={p.match}
                  disabled={isDone}
                  onClick={() => handleMatchAttempt(p.match)}
                  className={`w-full text-left p-3 rounded-xl border text-xs transition ${
                    isDone
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700 opacity-70'
                      : 'bg-slate-50 border-slate-200 hover:bg-emerald-50 hover:border-emerald-300'
                  }`}
                >
                  {p.match}
                </button>
              );
            })}
          </div>
        </div>
        {matched.length === PUZZLE_PAIRS.length && (
          <div className="mt-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-800 text-sm font-semibold">
            <Sparkles className="w-5 h-5 text-emerald-600" />
            All terms matched! Keep exploring lessons and quizzes to earn more Eco-Points.
          </div>
        )}
      </Modal>
    </div>
  );
}
