import React, { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';

/* -----------------------
   API helpers (from user)
   ----------------------- */
const BASE_URL = "http://localhost:3000";
async function apiGet(p) {
  const r = await fetch(`${BASE_URL}${p}`);
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}
const parseDate = (val) => {
  if (!val) return null;
  const d = new Date(val);
  return isNaN(d) ? null : d;
};

/* -----------------------
   Small UI atoms (no framer-motion)
   ----------------------- */
const StatCard = ({ label, count, bg, icon }) => {
  return (
    <div className="bg-white p-4 rounded-2xl shadow-lg flex items-center justify-between transition-transform transform hover:-translate-y-1 hover:shadow-2xl">
      <div>
        <p className="text-xs text-gray-500 uppercase tracking-wide">{label}</p>
        <div className="flex items-baseline gap-3">
          <span className="text-2xl font-bold">{count}</span>
          <span className="text-xs text-gray-400">last 30 days</span>
        </div>
      </div>
      <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white ${bg} text-lg font-semibold`}>{icon}</div>
    </div>
  );
};
StatCard.propTypes = { label: PropTypes.string.isRequired, count: PropTypes.number.isRequired, bg: PropTypes.string, icon: PropTypes.node };

/* -----------------------
   Circular progress (SVG)
   ----------------------- */
const CircleProgress = ({ value = 0, size = 84, stroke = 8, label }) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  const dash = (pct / 100) * c;
  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} className="transform -rotate-90">
        <defs>
          <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7c3aed" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#e6e6e6" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke="url(#grad)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${dash} ${c - dash}`} fill="none" />
      </svg>
      <div className="-mt-14 text-center">
        <div className="text-lg font-semibold">{Math.round(pct)}%</div>
        <div className="text-xs text-gray-400">{label}</div>
      </div>
    </div>
  );
};

/* -----------------------
   Task Track Item (timeline card)
   ----------------------- */
const TrackItem = ({ task }) => {
  const start = task.startDate ? new Date(task.startDate) : null;
  return (
    <div className="min-w-[260px] p-4 bg-white/70 backdrop-blur-md rounded-2xl shadow-md border border-gray-100 transition-transform hover:scale-[1.02]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <h3 className="font-semibold text-sm truncate">{task.title}</h3>
          <p className="text-xs text-gray-500 truncate mt-1">{task.description}</p>
          <div className="text-xs text-gray-400 mt-3">Assignee: <strong className="text-gray-700">{task.assignee}</strong></div>
        </div>
        <div className="text-right">
          <div className={`px-2 py-1 rounded-md text-xs font-medium text-white ${
            task.status === 'COMPLETED' ? 'bg-green-600' :
            task.status === 'IN PROGRESS' ? 'bg-yellow-500' :
            task.status === 'PENDING' ? 'bg-red-500' :
            'bg-slate-500'
          }`}>{task.status}</div>
          <div className="text-xs text-gray-400 mt-2">{start ? start.toLocaleDateString() : '—'}</div>
        </div>
      </div>
    </div>
  );
};
TrackItem.propTypes = { task: PropTypes.object.isRequired };

/* -----------------------
   Main Dashboard (single scroll container)
   ----------------------- */
export default function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  // UI state
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [search, setSearch] = useState('');

  // load data
  useEffect(() => {
    let mounted = true;
    const loadAll = async () => {
      setLoading(true);
      setErr('');
      try {
        const employees = await apiGet('/employees');
        const worksLists = await Promise.all(
          employees.map((e) => apiGet(`/employees/${e.id}/work`).catch(() => []))
        );
        const flat = [];
        employees.forEach((emp, i) => {
          const items = Array.isArray(worksLists[i]) ? worksLists[i] : [];
          items.forEach((w) => {
            flat.push({
              id: w.id,
              title: w.title,
              description: w.description ?? '',
              startDate: parseDate(w.start_date) ?? null,
              endDate: parseDate(w.end_date) ?? null,
              status: (w.status || 'PENDING').toUpperCase(),
              contact_number: w.contact_number ?? '',
              priority: w.priority ?? 'P0',
              assignee: emp.name,
              assigneeId: emp.id,
              destination: emp.destination ?? '',
              raw: w,
            });
          });
        });
        if (!mounted) return;
        setTasks(flat);
      } catch (e) {
        if (!mounted) return;
        setErr(e?.message || 'Failed to load tasks');
        setTasks([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadAll();
    return () => { mounted = false; };
  }, []);

  // stats
  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'COMPLETED').length;
    const inProgress = tasks.filter((t) => t.status === 'IN PROGRESS').length;
    const pending = tasks.filter((t) => t.status === 'PENDING').length;
    const deployed = tasks.filter((t) => t.status === 'DEPLOYED').length;
    const deferred = tasks.filter((t) => t.status === 'DEFERRED').length;
    const completionPct = total ? (completed / total) * 100 : 0;
    return { total, completed, inProgress, pending, deployed, deferred, completionPct };
  }, [tasks]);

  const pieData = useMemo(() => [
    { name: 'Completed', value: stats.completed },
    { name: 'In Progress', value: stats.inProgress },
    { name: 'Pending', value: stats.pending },
    { name: 'Deployed', value: stats.deployed },
    { name: 'Deferred', value: stats.deferred },
  ], [stats]);
  const COLORS = ['#0f766e', '#f59e0b', '#be185d', '#7c3aed', '#64748b'];

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (search && !(t.title + t.description + t.assignee).toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    }).sort((a, b) => {
      const da = a.startDate ? new Date(a.startDate) : new Date(0);
      const db = b.startDate ? new Date(b.startDate) : new Date(0);
      return da - db;
    });
  }, [tasks, statusFilter, priorityFilter, search]);

  const lineSeries = useMemo(() => {
    const days = 10;
    const now = new Date();
    const arr = Array.from({ length: days }).map((_, i) => {
      const d = new Date(now);
      d.setDate(now.getDate() - (days - 1 - i));
      const key = d.toISOString().slice(0, 10);
      return { date: key, count: 0 };
    });
    const map = Object.fromEntries(arr.map((a) => [a.date, 0]));
    tasks.forEach((t) => {
      if (!t.startDate) return;
      const k = new Date(t.startDate).toISOString().slice(0, 10);
      if (k in map) map[k]++;
    });
    return arr.map((a) => ({ date: a.date.slice(5), count: map[a.date] }));
  }, [tasks]);

  // single scroll container set to viewport height minus padding/header
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="w-full max-w-7xl h-[calc(100vh-48px)] bg-white rounded-2xl shadow-lg overflow-auto">
        <div className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <h1 className="text-2xl sm:text-3xl font-extrabold">Project Tasks</h1>
            <div className="flex gap-3 items-center w-full sm:w-auto">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks or assignee..." className="flex-1 sm:flex-none px-3 py-2 rounded-md border shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-md border shadow-sm">
                <option>All</option>
                <option>COMPLETED</option>
                <option>IN PROGRESS</option>
                <option>PENDING</option>
                <option>DEPLOYED</option>
                <option>DEFERRED</option>
              </select>
            </div>
          </div>

          {/* Top area: stat cards + circle */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <div className="col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard label="Total" count={stats.total} bg="bg-[#1d4ed8]" icon="T" />
              <StatCard label="Completed" count={stats.completed} bg="bg-[#0f766e]" icon="C" />
              <StatCard label="In Progress" count={stats.inProgress} bg="bg-[#f59e0b]" icon="P" />
            </div>

            <div className="bg-white rounded-2xl p-4 flex flex-col items-center justify-center border">
              <div className="w-full flex items-center justify-between mb-2">
                <div className="text-sm text-gray-500">Completion</div>
                <div className="text-xs text-gray-400">last 30 days</div>
              </div>
              <CircleProgress value={stats.completionPct} label={`${stats.completed}/${stats.total} done`} />
            </div>
          </div>

          {/* Charts area */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <div className="col-span-2 bg-white rounded-2xl p-4 border">
              <h3 className="text-sm font-semibold mb-3">Activity (last 10 days)</h3>
              <div style={{ height: 180 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={lineSeries} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" stroke="#7c3aed" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border">
              <h3 className="text-sm font-semibold mb-3">Status Breakdown</h3>
              <div style={{ height: 180 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={60} label>
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend height={36} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Track view */}
          <section className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xl font-semibold">Track View</h2>
              <div className="text-sm text-gray-500">{loading ? 'Loading...' : `${filteredTasks.length} shown`}{err ? ` — ${err}` : ''}</div>
            </div>
            <div className="overflow-x-auto py-2">
              <div className="flex gap-4 items-start px-2">
                {filteredTasks.length === 0 && (
                  <div className="p-6 text-sm text-gray-500">No tasks to show for selected filters.</div>
                )}
                {filteredTasks.map((t) => (
                  <TrackItem key={t.id} task={t} />
                ))}
              </div>
            </div>
          </section>

          {/* All tasks */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xl font-semibold">All Tasks</h2>
              <div className="text-sm text-gray-400">Tap or click a card to open details</div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTasks.map((t) => (
                <div key={t.id} className="p-4 bg-white rounded-2xl shadow transition-transform hover:-translate-y-1 border">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <h3 className="font-semibold">{t.title}</h3>
                      <p className="text-xs text-gray-500 mt-1 truncate">{t.description}</p>
                      <div className="text-xs text-gray-400 mt-3">Assignee: <strong className="text-gray-700">{t.assignee}</strong></div>
                    </div>
                    <div className="text-right">
                      <div className={`px-2 py-1 rounded-md text-xs font-medium text-white ${
                        t.status === 'COMPLETED' ? 'bg-green-600' :
                        t.status === 'IN PROGRESS' ? 'bg-yellow-500' :
                        t.status === 'PENDING' ? 'bg-red-500' :
                        'bg-slate-500'
                      }`}>{t.status}</div>
                      <div className="text-xs text-gray-400 mt-2">{t.startDate ? new Date(t.startDate).toLocaleDateString() : '—'}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="h-12" />
        </div>
      </div>
    </div>
  );
}
