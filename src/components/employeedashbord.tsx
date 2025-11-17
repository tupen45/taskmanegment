// components/employeedashbord.jsx
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  FiBell, FiPhone, FiCheckCircle, FiClock, FiUser, FiMapPin, FiRefreshCcw,
} from 'react-icons/fi';

const BASE_URL = 'http://localhost:3000';

async function apiGet(path) {
  const res = await fetch(`${BASE_URL}${path}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
async function apiPatch(path, body) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export default function Employeedashboard() {
  const employeeId = useSelector(s => s.auth?.user?.employeeId);
  const nameInAuth = useSelector(s => s.auth?.user?.name);

  const [employee, setEmployee] = useState(null);
  const [work, setWork] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  // confirm modal
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedWork, setSelectedWork] = useState(null);
  const [confirmInput, setConfirmInput] = useState('');

  // notifications
  const [notifOpen, setNotifOpen] = useState(false);
  const [newWorks, setNewWorks] = useState([]); // [{id,title}]
  const seenIdsRef = useRef(new Set());         // tracks already seen work ids

  const loadData = async () => {
    if (!employeeId) return;
    try {
      setLoading(true);
      setErr('');
      const emp = await apiGet(`/employees/${employeeId}`).catch(async () => {
        const all = await apiGet('/employees');
        return all.find(e => e.id === employeeId) || null;
      });
      const tasks = await apiGet(`/employees/${employeeId}/work`).catch(() => []);

      // detect new works by comparing with seenIdsRef
      const fresh = [];
      tasks.forEach(w => {
        if (!seenIdsRef.current.has(w.id)) {
          fresh.push({ id: w.id, title: w.title });
          seenIdsRef.current.add(w.id);
        }
      });
      if (fresh.length > 0) {
        setNewWorks(prev => [...fresh, ...prev].slice(0, 10));
      }

      setEmployee(emp || null);
      setWork(Array.isArray(tasks) ? tasks : []);
    } catch (e) {
      setErr(e?.message || 'Failed to load');
      setEmployee(null);
      setWork([]);
    } finally {
      setLoading(false);
    }
  };

  // initial load
  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeId]);

  // helpers
  const pending = useMemo(() => work.filter(w => w.status !== 'Completed'), [work]);
  const completed = useMemo(() => work.filter(w => w.status === 'Completed'), [work]);

  const openConfirm = (item) => {
    setSelectedWork(item);
    setConfirmInput('');
    setConfirmOpen(true);
  };
  const closeConfirm = () => {
    setConfirmOpen(false);
    setSelectedWork(null);
    setConfirmInput('');
  };

  const confirmComplete = async () => {
    if (!selectedWork) return;
    const inputTrim = String(confirmInput).trim();
    const actualId = String(selectedWork.id);
    if (inputTrim !== actualId) {
      alert('Work ID does not match. Please type the exact Work ID to confirm.');
      return;
    }
    try {
      await apiPatch(`/employees/${employeeId}/work/${selectedWork.id}`, { status: 'Completed' });
      setWork(prev => prev.map(w => (w.id === selectedWork.id ? { ...w, status: 'Completed' } : w)));
      closeConfirm();
    } catch (e) {
      alert(`Failed to update status: ${e.message || e}`);
    }
  };

  const formatDate = (value) => {
    if (!value) return '—';
    const d = new Date(value);
    return isNaN(d.getTime()) ? '—' : d.toLocaleDateString();
  };

  const StatPill = ({ icon: Icon, label, value, color }) => (
    <div className="flex items-center gap-2 rounded-lg border bg-white px-3 py-2 shadow-sm">
      <Icon className={color} />
      <span className="text-xs text-slate-600">{label}:</span>
      <span className="text-sm font-semibold">{value}</span>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-slate-50 to-white">
      {/* Top bar (full-width) */}
      <div className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b">
        <div className="w-full max-w-full mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 grid place-items-center font-bold">
              {(employee?.name || nameInAuth || 'E').slice(0,1).toUpperCase()}
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-semibold">Welcome, {employee?.name || nameInAuth || 'Employee'}</h1>
              <p className="text-xs text-slate-500">
                {employee?.destination ? <>Role: <span className="font-medium">{employee.destination}</span></> : '—'}
              </p>
            </div>
          </div>

          {/* Right actions: Refresh + Notifications */}
          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              className="p-2 rounded-lg border bg-white hover:bg-slate-50"
              title="Refresh"
            >
              <FiRefreshCcw />
            </button>

            <div className="relative">
              <button
                onClick={() => setNotifOpen(v => !v)}
                className="relative p-2 rounded-lg border bg-white hover:bg-slate-50"
                title="New tasks"
              >
                <FiBell />
                {newWorks.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] text-[11px] rounded-full bg-red-500 text-white grid place-items-center px-1">
                    {newWorks.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[92vw] sm:w-80 bg-white border rounded-xl shadow-lg p-2">
                  <div className="flex items-center justify-between px-2 py-1">
                    <span className="text-sm font-semibold">New tasks</span>
                    {newWorks.length > 0 && (
                      <button
                        className="text-xs text-indigo-600 hover:underline"
                        onClick={() => setNewWorks([])}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-64 overflow-auto">
                    {newWorks.length === 0 ? (
                      <div className="text-xs text-slate-500 px-2 py-3">No new tasks</div>
                    ) : (
                      newWorks.map(it => (
                        <div key={it.id} className="px-2 py-2 hover:bg-slate-50 rounded-lg text-sm flex items-center justify-between">
                          <span className="truncate pr-2">{it.title}</span>
                          <span className="text-[11px] text-slate-400">ID: {it.id}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Content container (full width, with comfortable horizontal padding) */}
      <div className="w-full max-w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Stats */}
        <div className="flex flex-wrap gap-3 mb-4">
          <StatPill icon={FiClock} label="Pending" value={pending.length} color="text-amber-500" />
          <StatPill icon={FiCheckCircle} label="Completed" value={completed.length} color="text-green-600" />
          <StatPill icon={FiUser} label="Employee ID" value={employeeId || '—'} color="text-slate-600" />
          {employee?.adress && (
            <StatPill icon={FiMapPin} label="Address" value={employee.adress} color="text-rose-600" />
          )}
        </div>

        {loading && <div className="mt-5 text-slate-600 text-sm">Loading your tasks…</div>}
        {err && <div className="mt-5 text-red-600 text-sm">Error: {err}</div>}

        {!loading && !err && (
          <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Pending */}
            <div className="rounded-2xl border bg-white shadow-sm overflow-hidden">
              <div className="px-4 py-3 border-b flex items-center justify-between">
                <h3 className="font-semibold">Pending</h3>
                <span className="text-xs text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                  {pending.length}
                </span>
              </div>

              {pending.length === 0 ? (
                <div className="p-4 text-sm text-slate-500">No pending tasks</div>
              ) : (
                <ul className="p-3 space-y-3">
                  {pending.map(item => (
                    <li key={item.id} className="border rounded-xl p-3 hover:bg-amber-50">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate">{item.title}</p>
                          <div className="mt-1 text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                            <span>Start: {formatDate(item.start_date || item.startDate)}</span>
                            <span>End: {formatDate(item.end_date || item.endDate)}</span>
                            <span>Priority: {item.priority || 'P0'}</span>
                            <span>Status: {item.status}</span>
                          </div>
                          {item.description && (
                            <p className="mt-2 text-sm text-slate-700 line-clamp-3">{item.description}</p>
                          )}
                        </div>

                        {/* Actions: stacked on mobile, inline on desktop */}
                        <div className="w-full sm:w-auto flex flex-col sm:flex-col items-stretch sm:items-end gap-2 mt-3 sm:mt-0">
                          <a
                            href={item.contact_number ? `tel:${item.contact_number}` : undefined}
                            onClick={(e) => { if (!item.contact_number) e.preventDefault(); }}
                            className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm px-3 py-2 rounded-lg border shadow-sm
                              ${item.contact_number ? 'bg-white hover:bg-slate-100 text-slate-800' : 'bg-white text-slate-400 cursor-not-allowed'}`}
                            title={item.contact_number ? `Call ${item.contact_number}` : 'No contact number'}
                          >
                            <FiPhone />
                            <span className="hidden sm:inline">Call</span>
                            <span className="sm:hidden">Call</span>
                          </a>

                          <button
                            onClick={() => openConfirm(item)}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm px-3 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-500"
                            title="Mark as Completed (requires Work ID)"
                          >
                            <FiCheckCircle className="opacity-90" />
                            <span>Complete</span>
                          </button>

                          <span className="text-[10px] text-slate-400 text-center sm:text-right">ID: {item.id}</span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Completed */}
            <div className="rounded-2xl border bg-white shadow-sm overflow-hidden">
              <div className="px-4 py-3 border-b flex items-center justify-between">
                <h3 className="font-semibold">Completed</h3>
                <span className="text-xs text-green-700 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">
                  {completed.length}
                </span>
              </div>

              {completed.length === 0 ? (
                <div className="p-4 text-sm text-slate-500">No completed tasks</div>
              ) : (
                <ul className="p-3 space-y-3">
                  {completed.map(item => (
                    <li key={item.id} className="border rounded-xl p-3 bg-green-50/40">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium line-through text-slate-600 truncate">{item.title}</p>
                          <div className="mt-1 text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                            <span>Start: {formatDate(item.start_date || item.startDate)}</span>
                            <span>End: {formatDate(item.end_date || item.endDate)}</span>
                            <span>Priority: {item.priority || 'P0'}</span>
                            <span>Status: {item.status}</span>
                          </div>
                          {item.description && (
                            <p className="mt-2 text-sm text-slate-600 line-clamp-3">{item.description}</p>
                          )}
                        </div>

                        <div className="w-full sm:w-auto flex flex-col items-stretch sm:items-end gap-2 mt-3 sm:mt-0">
                          <a
                            href={item.contact_number ? `tel:${item.contact_number}` : undefined}
                            onClick={(e) => { if (!item.contact_number) e.preventDefault(); }}
                            className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm px-3 py-2 rounded-lg border shadow-sm
                              ${item.contact_number ? 'bg-white hover:bg-slate-100 text-slate-800' : 'bg-white text-slate-400 cursor-not-allowed'}`}
                            title={item.contact_number ? `Call ${item.contact_number}` : 'No contact number'}
                          >
                            <FiPhone />
                            <span className="hidden sm:inline">Call</span>
                            <span className="sm:hidden">Call</span>
                          </a>
                          <span className="text-[10px] text-slate-400 text-center sm:text-right">ID: {item.id}</span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Confirm Modal (responsive) */}
      {confirmOpen && selectedWork && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <h3 className="text-lg font-semibold mb-1">Confirm Complete</h3>
            <p className="text-sm text-gray-600 mb-3">
              To mark <b>{selectedWork.title}</b> as <b>Completed</b>, type its Work ID:
              <span className="ml-1 font-mono px-2 py-0.5 rounded bg-gray-100 border text-xs">
                {selectedWork.id}
              </span>
            </p>
            <input
              autoFocus
              className="w-full border rounded-lg px-3 py-2 mb-3 outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Enter Work ID to confirm"
              value={confirmInput}
              onChange={(e) => setConfirmInput(e.target.value)}
            />
            <div className="flex flex-col sm:flex-row justify-end gap-2">
              <button onClick={closeConfirm} className="w-full sm:w-auto px-3 py-2 rounded-lg border">
                Cancel
              </button>
              <button
                onClick={confirmComplete}
                className="w-full sm:w-auto px-3 py-2 rounded-lg bg-indigo-600 text-white"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
