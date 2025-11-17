// src/components/AddTask.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { useDispatch } from 'react-redux';
import { addTask } from '../store/taskSlice';

// ---- simple API helper ----
const BASE_URL = 'http://localhost:3000';
async function apiGet(p){ const r = await fetch(`${BASE_URL}${p}`); if(!r.ok) throw new Error(await r.text()); return r.json(); }
async function apiPost(p, b){ const r = await fetch(`${BASE_URL}${p}`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(b)}); if(!r.ok) throw new Error(await r.text()); return r.json(); }

const AddTask = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [employees, setEmployees] = useState([]);
  const [loadingEmp, setLoadingEmp] = useState(true);
  const [empErr, setEmpErr] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    address: '',              // shown in UI but not sent
    startDate: new Date(),
    endDate: null,
    status: 'Pending',
    assignee: '',             // employee id
    priority: 'P0',
    contact_number: '',       // shown in UI and will be sent to customer
  });

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        setLoadingEmp(true); setEmpErr('');
        const list = await apiGet('/employees');
        if (!ignore) setEmployees(list);
      } catch (e) {
        if (!ignore) setEmpErr(e.message || 'Failed to load employees');
      } finally {
        if (!ignore) setLoadingEmp(false);
      }
    })();
    return () => { ignore = true; };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAssigneeChange = (e) => {
    const { value } = e.target;
    if (value === '__go__') { navigate('/allTask'); return; }
    setFormData(prev => ({ ...prev, assignee: value }));
  };

  const handleEndDateChange = (date) => setFormData(prev => ({ ...prev, endDate: date }));

  const handleStartDateChange = (date) => {
    if (date instanceof Date && !isNaN(date)) {
      setFormData(prev => ({ ...prev, startDate: date }));
      if (formData.endDate && formData.endDate < date) {
        setFormData(prev => ({ ...prev, endDate: null }));
      }
    }
  };

  // --- helper to call backend send-text ---
  async function sendWhatsApp(toRaw, message) {
    if (!toRaw || !String(toRaw).trim()) throw new Error('no recipient provided');
    const payload = { to: String(toRaw).trim(), body: message };
    const res = await fetch(`${BASE_URL}/send-text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const dataText = await res.text();
    let data;
    try { data = JSON.parse(dataText); } catch { data = { ok: false, error: dataText }; }
    if (!res.ok || data?.ok === false) {
      const errMsg = data?.error || data?.message || res.statusText || dataText;
      throw new Error(errMsg);
    }
    return data;
  }

  // --- submit handler (creates work and sends messages) ---
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.title.trim()) { alert('Please enter a title'); return; }
    if (!formData.assignee) { alert('Please select an assignee'); return; }
    if (formData.endDate && formData.endDate < formData.startDate) {
      alert('End date cannot be before start date'); return;
    }

    const payload = {
      title: formData.title.trim(),
      address: formData.address.trim(),
      startDate: formData.startDate ? formData.startDate.toISOString() : null,
      endDate: formData.endDate ? formData.endDate.toISOString() : null,
      status: formData.status,
      priority: formData.priority,
      contact_number: formData.contact_number.trim(),
    };

    try {
      // create work on backend
      const created = await apiPost(`/employees/${formData.assignee}/work`, payload);

      // update redux store
      dispatch(addTask({
        ...payload,
        id: created.id,
        employee_id: created.employee_id,
      }));

      // Prepare messages
      const taskRef = `TASK-${created.id}`;
      const custNumber = payload.contact_number; // may be empty
      const customerMsg = `Hello from RC TV Cable Service — your request has been registered. Reference number: ${taskRef}.`;

      // find assignee details from employees list
      const assigneeEmp = employees.find(e => String(e.id) === String(formData.assignee));
      // common employee phone columns could be mobile_number or mobile
      const assigneeNumber = (assigneeEmp && (assigneeEmp.mobile_number || assigneeEmp.mobile || assigneeEmp.contact_number || '')) || '';
      const assigneeMsg = `You have been assigned a new work: "${payload.title}"${payload.address ? ` at "${payload.address}"` : ''}. Contact: ${custNumber || 'N/A'}`;

      // Send messages sequentially to handle errors clearly
      const sendResults = { customer: null, assignee: null, errors: [] };

      // Send to customer if number present
      if (custNumber) {
        try {
          const r = await sendWhatsApp(custNumber, customerMsg);
          sendResults.customer = r;
        } catch (err) {
          console.error('Send to customer failed:', err);
          sendResults.errors.push({ who: 'customer', error: String(err.message || err) });
        }
      } else {
        sendResults.errors.push({ who: 'customer', error: 'customer contact_number missing — message skipped' });
      }

      // Send to assignee if number present
      if (assigneeNumber) {
        try {
          const r2 = await sendWhatsApp(assigneeNumber, assigneeMsg);
          sendResults.assignee = r2;
        } catch (err) {
          console.error('Send to assignee failed:', err);
          sendResults.errors.push({ who: 'assignee', error: String(err.message || err) });
        }
      } else {
        sendResults.errors.push({ who: 'assignee', error: 'assignee mobile number missing — message skipped' });
      }

      // reset form
      setFormData({
        title: '',
        address: '',
        startDate: new Date(),
        endDate: null,
        status: 'Pending',
        assignee: '',
        priority: 'P0',
        contact_number: '',
      });

      // show success and details
      let summary = `Task assigned successfully (ref: ${taskRef}).`;
      if (sendResults.errors.length) {
        summary += ' But some notifications failed or were skipped:\n' + sendResults.errors.map(e => `${e.who}: ${e.error}`).join('\n');
        alert(summary);
      } else {
        summary += ' Notifications sent to customer and assignee.';
        alert(summary);
      }

      // optionally navigate to tasks
      // navigate('/allTask');

    } catch (err) {
      console.error('Assign failed:', err);
      alert(`Failed to assign work: ${err?.message || err}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-indigo-50">
      {/* Decorative background (subtle) */}
      <svg className="pointer-events-none absolute inset-0 -z-10 w-full h-full opacity-20" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="g1" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#eef2ff" />
            <stop offset="100%" stopColor="#e0f2fe" />
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#g1)" />
        <circle cx="8%" cy="8%" r="120" fill="#c7d2fe" />
        <circle cx="88%" cy="14%" r="160" fill="#fce7f3" />
        <circle cx="82%" cy="82%" r="180" fill="#dbeafe" />
      </svg>

      {/* page padding — mobile-first; larger screens keep comfortable inner padding */}
      <div className="px-4 py-8 md:px-8 lg:px-12">

        {/* Header */}
        <div className="w-full max-w-full mx-auto mb-6">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-indigo-700 text-center md:text-left">
            Add New Task
          </h1>
        </div>

        {/* Card — full width on desktop */}
        <div className="w-full max-w-full mx-auto bg-white/90 backdrop-blur-sm border border-white/50 rounded-lg shadow-lg p-5 sm:p-6 md:p-8">
          <form onSubmit={handleSubmit} className="w-full">

            {/* Title */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-gray-700 mb-2">Title</label>
              <input
                id="title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Task Title"
                className="w-full px-4 py-3 rounded-md bg-gray-100 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </div>

            {/* Address */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-gray-700 mb-2">Address (not sent)</label>
              <textarea
                id="address"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Address"
                className="w-full px-4 py-3 rounded-md bg-gray-100 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
                rows={3}
              />
            </div>

            {/* Dates — stack on mobile, two columns on larger screens */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">Start Date</label>
                <DatePicker
                  selected={formData.startDate}
                  onChange={handleStartDateChange}
                  dateFormat="dd/MM/yyyy"
                  className="w-full px-4 py-3 rounded-md bg-gray-100 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">End Date</label>
                <DatePicker
                  selected={formData.endDate}
                  onChange={handleEndDateChange}
                  dateFormat="dd/MM/yyyy"
                  minDate={formData.startDate || undefined}
                  className="w-full px-4 py-3 rounded-md bg-gray-100 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>
            </div>

            {/* Status & Priority */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">Status</label>
                <select
                  id="status"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-md bg-gray-100 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Deployed">Deployed</option>
                  <option value="Deferred">Deferred</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">Priority</label>
                <select
                  id="priority"
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-md bg-gray-100 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                >
                  <option value="P0">P0</option>
                  <option value="P1">P1</option>
                  <option value="P2">P2</option>
                </select>
              </div>
            </div>

            {/* Assignee & Contact */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">Assign to</label>
                <select
                  id="assignee"
                  name="assignee"
                  value={formData.assignee}
                  onChange={handleAssigneeChange}
                  className="w-full px-4 py-3 rounded-md bg-gray-100 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                >
                  <option value="">Select</option>
                  <option value="__go__">➡ Go to Tasks Page</option>
                  {loadingEmp && <option value="" disabled>Loading employees…</option>}
                  {empErr && <option value="" disabled>Error loading employees</option>}
                  {!loadingEmp && !empErr && employees.map(e => (
                    <option key={e.id} value={e.id}>
                      {e.name} {e.destination ? `— ${e.destination}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">Contact number (sent to customer)</label>
                <input
                  id="contact_number"
                  name="contact_number"
                  value={formData.contact_number}
                  onChange={handleChange}
                  placeholder="Contact number (10-digit or E.164)"
                  className="w-full px-4 py-3 rounded-md bg-gray-100 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>
            </div>

            {/* Full-width action row */}
            <div className="mt-4">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-3 shadow transition"
              >
                Add Task
              </button>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
};

export default AddTask;
