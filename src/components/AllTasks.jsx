import { useEffect, useMemo, useState } from "react";
import TaskCard from "./TaskCard";
import { Link } from "react-router-dom";
import { IoFilterSharp, IoClose } from "react-icons/io5";

// ---- API helpers (use Vite proxy if you prefer) ----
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

const AllTasks = () => {
  const [tasks, setTasks] = useState([]); // loaded from API
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [startDate, setStartDate] = useState(null);
  const [toggle, settoggle] = useState(false);
  const [endDate, setEndDate] = useState(null);
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");

  const loadAll = async () => {
    setLoading(true);
    setErr("");
    try {
      const employees = await apiGet("/employees"); // [{ id, name, destination, ... }]
      const worksLists = await Promise.all(
        employees.map((e) => apiGet(`/employees/${e.id}/work`).catch(() => []))
      );
      console.log(tasks);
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
            status: w.status,
            contact_number:w.contact_number ?? "",
            priority: w.priority ?? "P0",
            assignee: emp.name,      // show employee name on the card
            assigneeId: emp.id,      // keep the id if needed later
            destination: emp.destination ?? "", // optional display
            raw: w,                  // raw row if TaskCard needs more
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
  }, []);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const tDate = task.startDate;
      const inRange =
        (!startDate || (tDate && tDate >= startDate)) &&
        (!endDate || (tDate && tDate <= endDate));
      const statusOk = statusFilter === "All" || task.status === statusFilter;
      const priOk = priorityFilter === "All" || task.priority === priorityFilter;
      return inRange && statusOk && priOk;
    });
  }, [tasks, startDate, endDate, statusFilter, priorityFilter]);

  return (
    <div className="w-[70%] mx-auto">
      <div className="mt-10">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl ubuntu-bold my-8 text-center">Task Board</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={loadAll}
              className="px-3 py-2 bg-gray-200 rounded-lg text-sm"
              disabled={loading}
              title="Refresh"
            >
              {loading ? "Loading…" : "Refresh"}
            </button>
            <div
              onClick={() => { settoggle(!toggle); }}
              className="flex justify-center items-center p-2 bg-indigo-500 rounded-xl cursor-pointer"
              title="Toggle filters"
            >
              {toggle ? (<IoClose className="text-xl text-white" />) : (<IoFilterSharp className="text-xl text-white" />)}
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center">
          <div className="text-indigo-500 font-semibold">All Task ({filteredTasks.length})</div>
        </div>

        {err && (
          <div className="mt-3 text-red-600 text-sm border border-red-200 bg-red-50 p-2 rounded">
            Error: {err}
          </div>
        )}

        <div className={`${toggle ? "flex" : "hidden"} mt-10 justify-between items-center sm:flex-row gap-4 flex-col-reverse`}>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex flex-col sm:flex-row gap-2 items-center">
              <p className="font-bold text-xl text-indigo-500">Filter</p>
              <div className="flex justify-center gap-[10px] sm:gap-2 flex-col sm:flex-row items-center">
                <input
                  className="bg-gray-200 p-2 rounded-xl w-[60vw] sm:w-auto appearance-none"
                  type="date"
                  value={startDate ? startDate.toISOString().split("T")[0] : ""}
                  onChange={(e) => setStartDate(e.target.value ? new Date(e.target.value) : null)}
                />
                <input
                  className="bg-gray-200 p-2 rounded-xl w-[60vw] sm:w-auto appearance-none"
                  type="date"
                  value={endDate ? endDate.toISOString().split("T")[0] : ""}
                  onChange={(e) => setEndDate(e.target.value ? new Date(e.target.value) : null)}
                />
              </div>
            </div>
          </div>

          <div className="flex gap-2 flex-col sm:flex-row items-center">
            <p className="font-bold text-xl text-indigo-400">Sort</p>
            <div className="flex justify-center gap-[10px] sm:gap-3 flex-row items-center">
              <select
                className="bg-gray-200 p-2 rounded-xl"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Status</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Deployed">Deployed</option>
                <option value="Deferred">Deferred</option>
              </select>
              <select
                className="bg-gray-200 p-2 rounded-xl"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
              >
                <option value="All">All Priority</option>
                <option value="P0">P0</option>
                <option value="P1">P1</option>
                <option value="P2">P2</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center mt-16 text-gray-600">Loading tasks…</div>
      ) : filteredTasks.length > 0 ? (
        <div className="flex flex-wrap gap-y-4 gap-x-14 justify-center overflow-y-scroll mt-5 h-[80vh] sm:h-[80vh]">
          {filteredTasks.map((task) => (
            <TaskCard
              key={task.id}
              id={task.id}
              title={task.title}
              description={task.description}
              contact_number={task.contact_number}
              startDate={task.startDate}
              endDate={task.endDate}
              status={task.status}
              assignee={task.assignee}     // employee name
              priority={task.priority}
              work={task.raw}              // raw row if your card needs columns
            />
          ))}
        </div>
      ) : (
        <div className="text-center mt-[17vh] sm:mt-[30vh]">
          <p>
            No tasks found.{" "}
            <Link to="/addTask" className="text-indigo-500">
              Add a new task
            </Link>
          </p>
        </div>
      )}
    </div>
  );
};

export default AllTasks;
