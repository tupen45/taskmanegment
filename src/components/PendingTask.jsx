// components/AllTasks.jsx
import { useEffect, useMemo, useState } from "react";
import TaskCard from "./TaskCard"; // optional: still available if you want card rendering elsewhere
import { Link } from "react-router-dom";

// ---- API helpers (use Vite proxy if you prefer) ----
const BASE_URL = "https://task-backend-baaq.onrender.com";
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

const fmtDate = (d) => {
  if (!d) return "—";
  const dt = d instanceof Date ? d : new Date(d);
  if (isNaN(dt)) return "—";
  return dt.toLocaleDateString();
};

function SkeletonRow() {
  return (
    <div className="animate-pulse bg-white border rounded-lg p-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-gray-200" />
        <div className="flex-1">
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
          <div className="h-3 bg-gray-200 rounded w-1/3" />
        </div>
      </div>
    </div>
  );
}

export default function AllTasks() {
  const [tasks, setTasks] = useState([]); // flattened tasks from API
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [statusFilter, setStatusFilter] = useState("Pending"); // keep 'Pending' by default
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [selectedTask, setSelectedTask] = useState(null); // for modal

  // load everything: employees + each employee's work => flattened tasks list
  const loadAll = async () => {
    setLoading(true);
    setErr("");
    try {
      const employees = await apiGet("/employees"); // [{ id, name, destination, ... }]
      const worksLists = await Promise.all(
        employees.map((e) => apiGet(`/employees/${e.id}/work`).catch(() => []))
      );

      // Flatten and normalize
      const flat = [];
      employees.forEach((emp, i) => {
        const items = Array.isArray(worksLists[i]) ? worksLists[i] : [];
        items.forEach((w) => {
          flat.push({
            id: w.id,
            title: w.title,
            description: w.description ?? "",
            startDate: parseDate(w.start_date) ?? null,
            endDate: parseDate(w.end_date) ?? null,
            status: (w.status ?? "Pending"),
            contact_number: w.contact_number ?? "",
            priority: w.priority ?? "P0",
            assignee: emp.name ?? "",
            assigneeId: emp.id,
            destination: emp.destination ?? "",
            raw: w,
          });
        });
      });
      setTasks(flat);
    } catch (e) {
      setErr(e?.message || "Failed to load tasks");
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Only show tasks whose status is Pending (case-insensitive), then apply date + priority filters.
  const filteredTasks = useMemo(() => {
    const lowerStatus = (statusFilter || "").toLowerCase();
    return tasks.filter((task) => {
      // only pending
      if (!task?.status || String(task.status).toLowerCase() !== "pending") return false;

      const tDate = task.startDate;
      const inRange =
        (!startDate || (tDate && tDate >= startDate)) &&
        (!endDate || (tDate && tDate <= endDate));
      const priOk = priorityFilter === "All" || task.priority === priorityFilter;
      return inRange && priOk;
    });
  }, [tasks, startDate, endDate, statusFilter, priorityFilter]);

  // ESC closes modal
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setSelectedTask(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 to-white w-full">
      <div className="w-full max-w-full px-4 sm:px-6 lg:px-10 mx-auto py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-indigo-700">Pending Tasks (List)</h1>
            <p className="text-sm text-slate-600 mt-1">Touch-friendly list. Tap a row to view details.</p>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <button
              onClick={loadAll}
              disabled={loading}
              className="px-3 py-2 bg-white border rounded-md shadow-sm text-sm"
            >
              {loading ? "Loading…" : "Refresh"}
            </button>

            <button
              onClick={() => setFiltersOpen((v) => !v)}
              className="px-3 py-2 bg-indigo-600 text-white rounded-md ml-2 text-sm"
              aria-expanded={filtersOpen}
            >
              {filtersOpen ? "Hide Filters" : "Filters"}
            </button>
          </div>
        </div>

        {err && (
          <div className="mt-4 text-red-600 text-sm border border-red-100 bg-red-50 p-2 rounded">
            Error: {err}
          </div>
        )}

        {/* Filters (collapsed by default on small) */}
        <div className={`mt-6 transition-all ${filtersOpen ? "block" : "hidden md:block"}`}>
          <div className="bg-white border rounded-lg p-4 shadow-sm flex flex-col md:flex-row gap-4 md:items-center">
            <div className="flex items-center gap-2 w-full md:w-auto">
              <label className="text-sm font-semibold text-indigo-600 mr-2">Start</label>
              <input
                type="date"
                value={startDate ? startDate.toISOString().split("T")[0] : ""}
                onChange={(e) => setStartDate(e.target.value ? new Date(e.target.value) : null)}
                className="px-3 py-2 rounded-md bg-gray-100 border"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <label className="text-sm font-semibold text-indigo-600 mr-2">End</label>
              <input
                type="date"
                value={endDate ? endDate.toISOString().split("T")[0] : ""}
                onChange={(e) => setEndDate(e.target.value ? new Date(e.target.value) : null)}
                className="px-3 py-2 rounded-md bg-gray-100 border"
                min={startDate ? startDate.toISOString().split("T")[0] : undefined}
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <label className="text-sm font-semibold text-indigo-600 mr-2">Priority</label>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="px-3 py-2 rounded-md bg-gray-100 border"
              >
                <option value="All">All</option>
                <option value="P0">P0</option>
                <option value="P1">P1</option>
                <option value="P2">P2</option>
              </select>
            </div>

            <div className="ml-auto flex gap-2">
              <button
                onClick={() => { setStartDate(null); setEndDate(null); setPriorityFilter("All"); }}
                className="px-3 py-2 rounded-md border bg-white"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* List */}
        <div className="mt-6">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)}
            </div>
          ) : filteredTasks.length > 0 ? (
            <ul className="space-y-3">
              {filteredTasks.map((task) => (
                <li
                  key={task.id}
                  onClick={() => setSelectedTask(task)}
                  className="bg-white border rounded-lg p-4 hover:shadow-md transition cursor-pointer flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-700 grid place-items-center font-semibold">
                      {(task.assignee || "U").slice(0,1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-base font-semibold truncate">{task.title || "Untitled task"}</p>
                      <p className="text-xs text-gray-500 truncate">
                        {task.assignee ? `Assigned to ${task.assignee}` : "Unassigned"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="hidden sm:block text-xs text-gray-400">ID: {task.id}</div>
                    <div className="text-xs text-gray-500">
                      Start: <span className="font-medium">{fmtDate(task.startDate)}</span>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); setSelectedTask(task); }}
                      className="px-3 py-1.5 rounded-md bg-indigo-600 text-white text-sm"
                    >
                      Details
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-center py-20">
              <p className="text-gray-600">
                No pending tasks.{" "}
                <Link to="/addTask" className="text-indigo-600 font-medium">
                  Add a new task
                </Link>
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {selectedTask && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 px-4"
          onClick={() => setSelectedTask(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold">{selectedTask.title}</h2>
                <p className="text-xs text-gray-500 mt-1">{selectedTask.assignee ? `Assigned to ${selectedTask.assignee}` : 'Unassigned'}</p>
                <p className="text-xs text-gray-400 mt-1">ID: {selectedTask.id}</p>
              </div>

              <div className="flex gap-2">
                <button onClick={() => setSelectedTask(null)} className="px-3 py-2 rounded-lg border">Close</button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="text-sm font-medium text-gray-700">Description</h4>
                <p className="mt-2 text-sm text-gray-700 whitespace-pre-wrap">{selectedTask.description || "No description"}</p>
              </div>

              <div>
                <h4 className="text-sm font-medium text-gray-700">Details</h4>
                <ul className="mt-2 text-sm text-gray-700 space-y-2">
                  <li><strong>Start:</strong> {fmtDate(selectedTask.startDate)}</li>
                  <li><strong>End:</strong> {fmtDate(selectedTask.endDate)}</li>
                  <li><strong>Priority:</strong> {selectedTask.priority}</li>
                  <li><strong>Status:</strong> {selectedTask.status}</li>
                  <li><strong>Contact:</strong> {selectedTask.contact_number ? (<a href={`tel:${selectedTask.contact_number}`} className="text-indigo-600">{selectedTask.contact_number}</a>) : '—'}</li>
                  {selectedTask.destination && <li><strong>Destination:</strong> {selectedTask.destination}</li>}
                </ul>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => navigator.clipboard?.writeText(String(selectedTask.id))} className="px-3 py-2 rounded-md border text-sm">Copy ID</button>
              <a href={`/employee/${selectedTask.assigneeId}`} className="px-3 py-2 rounded-md bg-indigo-600 text-white text-sm">View Assignee</a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
