import { useEffect, useMemo, useState } from 'react';

// ---------- API client ----------
const BASE_URL = 'http://localhost:3000'; // your API

async function apiGet(path) {
  const res = await fetch(`${BASE_URL}${path}`);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}
async function apiPost(path, body) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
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

// ---------- Component ----------
export default function Employee() {
  const [employees, setEmployees] = useState([]);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('ALL'); // ALL | PENDING | COMPLETED

  // modal state (single popup)
  const [isModalOpen, setModalOpen] = useState(false);
  const [activeEmp, setActiveEmp] = useState(null); // { id, name, designation, mobile, address, work: [...] }
  const [newTaskTitle, setNewTaskTitle] = useState('');

  // Add Employee modal state
  const [isAddEmpOpen, setAddEmpOpen] = useState(false);
  const [newEmployee, setNewEmployee] = useState({
    name: '',
    destination: '',
    mobile_number: '',
    adress: '',
  });
  const [addingEmp, setAddingEmp] = useState(false);

  // fetch states
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  // Load employees + their work from API
  const loadEmployeesWithWork = async () => {
    setLoading(true);
    setErr('');
    try {
      const list = await apiGet('/employees');

      // Normalize employee fields and attach work from /employees/:id/work
      const withWork = await Promise.all(
        list.map(async (e) => {
          const emp = {
            id: e.id,
            name: e.name,
            designation: e.destination ?? e.designation ?? '',
            mobile: e.mobile_number ?? e.mobile ?? e.contact_number ?? '',
            address: e.adress ?? e.address ?? '',
            work: [],
          };
          try {
            const work = await apiGet(`/employees/${e.id}/work`);
            emp.work = Array.isArray(work)
              ? work.map(w => ({
                  id: w.id,
                  title: w.title,
                  status: w.status === 'Completed' ? 'Completed' : 'Pending',
                  raw: w,
                }))
              : [];
          } catch {
            emp.work = [];
          }
          return emp;
        })
      );

      setEmployees(withWork);
    } catch (e) {
      setErr(e.message || 'Failed to load');
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployeesWithWork();
  }, []);

  // open modal for employee
  const openModal = (emp) => {
    setActiveEmp(emp);
    setNewTaskTitle('');
    setModalOpen(true);
  };
  const closeModal = () => {
    setModalOpen(false);
    setActiveEmp(null);
    setNewTaskTitle('');
  };

  // add work for the active employee (optimistic)
  const addWorkForActive = async () => {
    if (!newTaskTitle.trim() || !activeEmp) return;
    const title = newTaskTitle.trim();
    const empId = activeEmp.id;

    // optimistic update: temp id
    const tempId = crypto.randomUUID?.() ?? `temp-${Date.now()}`;
    setEmployees(prev =>
      prev.map(e =>
        e.id === empId ? { ...e, work: [{ id: tempId, title, status: 'Pending', raw: {} }, ...e.work] } : e
      )
    );

    // also update activeEmp in modal for immediate UI feedback
    setActiveEmp(prev => prev ? { ...prev, work: [{ id: tempId, title, status: 'Pending', raw: {} }, ...prev.work] } : prev);

    setNewTaskTitle('');

    try {
      const saved = await apiPost(`/employees/${empId}/work`, { title });
      // replace temp with saved
      setEmployees(prev =>
        prev.map(e =>
          e.id === empId
            ? {
                ...e,
                work: e.work.map(w => (w.id === tempId ? {
                  id: saved.id,
                  title: saved.title,
                  status: saved.status === 'Completed' ? 'Completed' : 'Pending',
                  raw: saved,
                } : w)),
              }
            : e
        )
      );
      setActiveEmp(prev => prev ? { ...prev, work: prev.work.map(w => (w.id === tempId ? {
        id: saved.id,
        title: saved.title,
        status: saved.status === 'Completed' ? 'Completed' : 'Pending',
        raw: saved,
      } : w)) } : prev);
    } catch (e) {
      // rollback
      setEmployees(prev =>
        prev.map(emp =>
          emp.id === empId ? { ...emp, work: emp.work.filter(w => w.id !== tempId) } : emp
        )
      );
      setActiveEmp(prev => prev ? { ...prev, work: prev.work.filter(w => w.id !== tempId) } : prev);
      alert(`Failed to add work: ${e.message || e}`);
    }
  };

  // toggle status for a specific work (optimistic)
  const toggleWorkStatus = async (empId, workId) => {
    const emp = employees.find(e => e.id === empId);
    const target = emp?.work.find(w => w.id === workId);
    if (!target) return;
    const prevStatus = target.status;
    const nextStatus = prevStatus === 'Completed' ? 'Pending' : 'Completed';

    // optimistic update in employees list
    setEmployees(prev =>
      prev.map(e =>
        e.id === empId ? { ...e, work: e.work.map(w => (w.id === workId ? { ...w, status: nextStatus } : w)) } : e
      )
    );
    // update modal activeEmp if open and matches
    setActiveEmp(prev => prev && prev.id === empId ? { ...prev, work: prev.work.map(w => (w.id === workId ? { ...w, status: nextStatus } : w)) } : prev);

    try {
      await apiPatch(`/employees/${empId}/work/${workId}`, { status: nextStatus });
    } catch (e) {
      // rollback on error
      setEmployees(prev =>
        prev.map(e =>
          e.id === empId ? { ...e, work: e.work.map(w => (w.id === workId ? { ...w, status: prevStatus } : w)) } : e
        )
      );
      setActiveEmp(prev => prev && prev.id === empId ? { ...prev, work: prev.work.map(w => (w.id === workId ? { ...w, status: prevStatus } : w)) } : prev);
      alert(`Failed to update status: ${e.message || e}`);
    }
  };

  // computed stats
  const stats = useMemo(() => {
    let pending = 0;
    let completed = 0;
    employees.forEach(e => e.work?.forEach(w => (w.status === 'Completed' ? completed++ : pending++)));
    return { total: pending + completed, pending, completed };
  }, [employees]);

  // filtered list by query and tab
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return employees
      .map(e => {
        const pending = (e.work || []).filter(w => w.status !== 'Completed');
        const completed = (e.work || []).filter(w => w.status === 'Completed');
        const byTabWork = tab === 'ALL' ? e.work : (tab === 'COMPLETED' ? completed : pending);
        return { ...e, work: byTabWork.filter(w => q ? (w.title?.toLowerCase()?.includes(q)) : true) };
      })
      .filter(e => {
        if (!q) return true;
        return (
          e.name.toLowerCase().includes(q) ||
          (e.designation || '').toLowerCase().includes(q) ||
          (e.mobile || '').toLowerCase().includes(q) ||
          (e.address || '').toLowerCase().includes(q) ||
          (e.work || []).some(w => w.title?.toLowerCase().includes(q))
        );
      });
  }, [employees, query, tab]);

  // -------------- Add Employee functions ----------------
  const openAddEmployee = () => {
    setNewEmployee({ name: '', destination: '', mobile_number: '', adress: '' });
    setAddEmpOpen(true);
  };
  const closeAddEmployee = () => {
    setAddEmpOpen(false);
    setAddingEmp(false);
  };

  const handleNewEmployeeChange = (e) => {
    const { name, value } = e.target;
    setNewEmployee(prev => ({ ...prev, [name]: value }));
  };

  const submitAddEmployee = async (e) => {
    e.preventDefault();
    const name = (newEmployee.name || '').trim();
    if (!name) return alert('Employee name is required');
    setAddingEmp(true);

    try {
      const payload = {
        name,
        destination: newEmployee.destination?.trim() || null,
        mobile_number: newEmployee.mobile_number?.trim() || null,
        adress: newEmployee.adress?.trim() || null,
      };

      const created = await apiPost('/employees', payload);

      // Normalize created item to local shape
      const emp = {
        id: created.id,
        name: created.name,
        designation: created.destination ?? '',
        mobile: created.mobile_number ?? '',
        address: created.adress ?? '',
        work: [],
      };

      // prepend to employees list
      setEmployees(prev => [emp, ...prev]);
      closeAddEmployee();
      alert('Employee added successfully');
    } catch (err) {
      console.error('Add employee failed:', err);
      alert(`Failed to add employee: ${err?.message || err}`);
      setAddingEmp(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 w-full">
      {/* Header */}
      <div className="w-full bg-white/95 border-b sticky top-0 z-30">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 max-w-full">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold">Employee List</h1>
            <p className="text-sm text-gray-500 mt-1">Tap an employee to view their pending & completed work.</p>
          </div>

          {/* search + refresh + add-employee section */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto mt-3 lg:mt-0">
            <input
              className="px-4 py-2 rounded-2xl border bg-white shadow w-full lg:w-64 focus:outline-none focus:ring"
              placeholder="Search employees or work…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />

            <button
              onClick={loadEmployeesWithWork}
              className="px-4 py-2 rounded-2xl border bg-white shadow"
              disabled={loading}
            >
              {loading ? 'Loading…' : 'Refresh'}
            </button>

            <button
              onClick={openAddEmployee}
              className="px-4 py-2 rounded-2xl border bg-indigo-600 text-white shadow"
            >
              + Add Employee
            </button>
          </div>

          {/* Tabs - hidden on mobile (visible md and up) */}
          <div className="hidden md:inline-flex inline-flex rounded-2xl bg-white shadow border overflow-hidden">
            <button
              className={`px-4 py-2 text-sm font-medium ${tab === 'ALL' ? 'bg-gray-900 text-white' : 'text-gray-700'}`}
              onClick={() => setTab('ALL')}
            >
              All
            </button>
            <button
              className={`px-4 py-2 text-sm font-medium ${tab === 'PENDING' ? 'bg-gray-900 text-white' : 'text-gray-700'}`}
              onClick={() => setTab('PENDING')}
            >
              Pending
            </button>
            <button
              className={`px-4 py-2 text-sm font-medium ${tab === 'COMPLETED' ? 'bg-gray-900 text-white' : 'text-gray-700'}`}
              onClick={() => setTab('COMPLETED')}
            >
              Completed
            </button>
          </div>
        </div>
      </div>

      {/* Stats - hidden on mobile (visible md and up) */}
      <div className="w-full px-4 sm:px-6 lg:px-8 py-4 max-w-full">
        <div className="hidden md:grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard label="Total Work" value={stats.total} />
          <StatCard label="Pending" value={stats.pending} />
          <StatCard label="Completed" value={stats.completed} />
        </div>
        {loading && <div className="mt-4 text-gray-600 text-sm">Loading employees…</div>}
        {err && <div className="mt-4 text-red-600 text-sm">Error: {err}</div>}
      </div>

      {/* List view */}
      <div className="w-full px-4 sm:px-6 lg:px-8 pb-12 max-w-full">
        <ul className="divide-y bg-white rounded-lg shadow">
          {filtered.map(emp => {
            const pendingCount = (emp.work || []).filter(w => w.status !== 'Completed').length;
            const completedCount = (emp.work || []).filter(w => w.status === 'Completed').length;
            return (
              <li
                key={emp.id}
                className="p-4 flex items-center justify-between gap-4 cursor-pointer hover:bg-gray-50"
                onClick={() => openModal(emp)}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 grid place-items-center font-bold">
                      {emp.name?.slice(0,1).toUpperCase() || 'E'}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{emp.name}</p>
                      <p className="text-xs text-gray-500 truncate">{emp.designation || '—'}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {/* counts - hidden on mobile (visible md and up) */}
                  <div className="hidden md:block text-xs text-gray-500 text-right mr-2">
                    <div>Pending: <span className="font-semibold text-amber-600">{pendingCount}</span></div>
                    <div>Completed: <span className="font-semibold text-green-600">{completedCount}</span></div>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); openModal(emp); }}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm"
                  >
                    Open
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        {!loading && filtered.length === 0 && (
          <div className="text-sm text-gray-600 mt-6">No employees found.</div>
        )}
      </div>

      {/* Modal - shows pending and completed work for activeEmp */}
      {isModalOpen && activeEmp && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 px-4">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold">{activeEmp.name}</h2>
                <p className="text-sm text-gray-500">{activeEmp.designation || '—'}</p>
                {!!activeEmp.mobile && <p className="text-sm text-gray-600 mt-1">📞 {activeEmp.mobile}</p>}
                {!!activeEmp.address && <p className="text-xs text-gray-500 mt-1 truncate">{activeEmp.address}</p>}
              </div>

              <div className="flex gap-2">
                <button onClick={closeModal} className="px-3 py-2 rounded-lg border">Close</button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Pending */}
              <div className="rounded-lg border p-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Pending ({activeEmp.work.filter(w => w.status !== 'Completed').length})</h3>
                </div>

                {activeEmp.work.filter(w => w.status !== 'Completed').length === 0 ? (
                  <div className="text-sm text-gray-500 mt-3">No pending work</div>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {activeEmp.work.filter(w => w.status !== 'Completed').map(w => (
                      <li key={w.id} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
                        <div className="min-w-0">
                          <p className="text-sm truncate">{w.title}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => toggleWorkStatus(activeEmp.id, w.id)}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm"
                          >
                            Mark Complete
                          </button>
                          <span className="text-xs text-gray-400">ID: {w.id}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Completed */}
              <div className="rounded-lg border p-3 bg-green-50">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Completed ({activeEmp.work.filter(w => w.status === 'Completed').length})</h3>
                </div>

                {activeEmp.work.filter(w => w.status === 'Completed').length === 0 ? (
                  <div className="text-sm text-gray-500 mt-3">No completed work</div>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {activeEmp.work.filter(w => w.status === 'Completed').map(w => (
                      <li key={w.id} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 bg-white">
                        <div className="min-w-0">
                          <p className="text-sm line-through truncate text-gray-600">{w.title}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => toggleWorkStatus(activeEmp.id, w.id)}
                            className="px-3 py-1.5 rounded-lg border text-sm"
                          >
                            Mark Pending
                          </button>
                          <span className="text-xs text-gray-400">ID: {w.id}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Add new work input */}
            <div className="mt-5">
              <h4 className="text-sm font-semibold mb-2">Add new work</h4>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="flex-1 border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Title (e.g., 'Fix login redirect')"
                />
                <button onClick={addWorkForActive} className="px-4 py-2 rounded-lg bg-indigo-600 text-white">
                  Add
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Employee Modal */}
      {isAddEmpOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 px-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Add Employee</h3>
              <button onClick={closeAddEmployee} className="text-sm px-3 py-1 rounded border">Close</button>
            </div>

            <form onSubmit={submitAddEmployee} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-700">Name</label>
                <input
                  name="name"
                  value={newEmployee.name}
                  onChange={handleNewEmployeeChange}
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                  placeholder="Employee name"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700">Destination / Designation</label>
                <input
                  name="destination"
                  value={newEmployee.destination}
                  onChange={handleNewEmployeeChange}
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                  placeholder="e.g., Field Technician"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700">Mobile Number</label>
                <input
                  name="mobile_number"
                  value={newEmployee.mobile_number}
                  onChange={handleNewEmployeeChange}
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                  placeholder="10-digit or +CC number"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700">Address</label>
                <textarea
                  name="adress"
                  value={newEmployee.adress}
                  onChange={handleNewEmployeeChange}
                  className="w-full mt-1 px-3 py-2 border rounded-lg"
                  placeholder="Optional address"
                  rows={2}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button type="button" onClick={closeAddEmployee} className="px-4 py-2 rounded-lg border">
                  Cancel
                </button>
                <button type="submit" disabled={addingEmp} className="px-4 py-2 rounded-lg bg-indigo-600 text-white">
                  {addingEmp ? 'Adding…' : 'Add Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* Small helper components */
function StatCard({ label, value }) {
  return (
    <div className="rounded-2xl bg-white border shadow p-4">
      <p className="text-sm text-gray-600">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}
