import PropTypes from 'prop-types';
import { useDispatch } from 'react-redux';
import { updateTask } from '../store/taskSlice';
import { useState, useMemo } from 'react';
import { FiPhone, FiFlag, FiCalendar, FiUser } from 'react-icons/fi';

const statusBadge = (s) => {
  const key = (s || '').toLowerCase();
  switch (key) {
    case 'completed': return 'bg-green-100 text-green-700 border-green-200';
    case 'in progress': return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'pending': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    case 'deferred': return 'bg-gray-100 text-gray-700 border-gray-200';
    case 'deployed': return 'bg-purple-100 text-purple-700 border-purple-200';
    default: return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

const statusBorder = (s) => {
  const key = (s || '').toLowerCase();
  switch (key) {
    case 'completed': return 'border-l-green-500';
    case 'in progress': return 'border-l-blue-500';
    case 'pending': return 'border-l-yellow-500';
    case 'deferred': return 'border-l-gray-400';
    case 'deployed': return 'border-l-purple-500';
    default: return 'border-l-slate-400';
  }
};

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return isNaN(d.getTime()) ? '—' : d.toLocaleDateString();
};

const getInitials = (name) =>
  (name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() || '')
    .join('') || 'U';

const TaskCard = ({
  id,
  title,
  description,
  contact_number,
  startDate,
  endDate,
  status,
  assignee,
  priority,
  work, // legacy display fallback
}) => {
  const dispatch = useDispatch();

  // modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [justCompleted, setJustCompleted] = useState(false);

  const startDateStr = useMemo(() => formatDate(startDate), [startDate]);
  const endDateStr = useMemo(() => formatDate(endDate), [endDate]);

  const assigneeDisplay = (assignee?.trim() || work?.trim() || 'Unassigned');
  const initials = getInitials(assigneeDisplay);
  const isCompleted = justCompleted || (status || '').toLowerCase() === 'completed';

  const openCompleteModal = () => {
    if (isCompleted) return;
    setCode('');
    setError('');
    setIsModalOpen(true);
  };
  const closeModal = () => {
    setIsModalOpen(false);
    setCode('');
    setError('');
  };
  const submitCode = () => {
    if (code.trim() === '1234') {
      dispatch(updateTask({ id, status: 'Completed' }));
      setJustCompleted(true);
      closeModal();
    } else {
      setError('Code not matched. Try again.');
    }
  };

  return (
    <div
      className={`relative flex flex-col rounded-2xl bg-white shadow-sm border ${statusBorder(status)} border-l-4 w-80 h-[360px] overflow-hidden`}
    >
      {/* Header */}
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-semibold text-lg leading-6 truncate">{title}</h3>
            <div className="mt-1 flex items-center gap-2">
              <span className={`text-[11px] px-2 py-0.5 rounded-full border ${statusBadge(isCompleted ? 'Completed' : status)}`}>
                {isCompleted ? 'Completed' : (status || 'Pending')}
              </span>
              <span className="text-[11px] px-2 py-0.5 rounded-full border bg-slate-50 text-slate-700 border-slate-200">
                {priority || 'P0'}
              </span>
            </div>
          </div>

          {/* Assignee chip with initials */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-sm font-bold">
              {initials}
            </div>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="px-4">
        {description ? (
          <p className="text-sm text-slate-700 line-clamp-3">{description}</p>
        ) : (
          <p className="text-sm text-slate-400 italic">No description</p>
        )}

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 text-sm">
            <FiUser className="shrink-0" />
            <span className="truncate" title={assigneeDisplay}>{assigneeDisplay}</span>
          </div>
          <div className="flex items-center gap-2 text-sm justify-end">
            <FiFlag className="shrink-0" />
            <span>{priority || 'P0'}</span>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <FiCalendar className="shrink-0" />
            <span title="Start date">{startDateStr}</span>
          </div>
          <div className="flex items-center gap-2 text-sm justify-end">
            <FiCalendar className="shrink-0" />
            <span title="End date">{endDateStr}</span>
          </div>
        </div>
      </div>

      {/* Footer actions */}
      <div className="mt-auto p-4 flex items-center justify-between bg-slate-50 border-t">
        {/* Call button (tel:) */}
        <a
          href={contact_number ? `tel:${contact_number}` : undefined}
          onClick={(e) => { if (!contact_number) e.preventDefault(); }}
          className={`inline-flex items-center gap-2 text-sm font-medium px-3 py-2 rounded-lg border shadow-sm
            ${contact_number ? 'bg-white hover:bg-slate-100 text-slate-800' : 'bg-white text-slate-400 cursor-not-allowed'}`}
          title={contact_number ? `Call ${contact_number}` : 'No contact number'}
        >
          <FiPhone />
          <span>Call</span>
        </a>

        {/* Complete button (opens modal to enter code) */}
        <button
          onClick={openCompleteModal}
          type="button"
          className={`inline-flex items-center justify-center gap-2 select-none uppercase font-semibold text-xs py-2 px-4 rounded-lg shadow
            ${isCompleted ? 'bg-green-200 text-green-800' : 'bg-indigo-600 text-white hover:bg-indigo-500'}`}
        >
          {isCompleted ? 'Completed' : 'Mark Complete'}
        </button>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40">
          <div className="w-[92%] max-w-sm rounded-xl bg-white p-5 shadow-2xl">
            <h3 className="text-lg font-semibold mb-1">Enter Code</h3>
            <p className="text-sm text-gray-600 mb-3">
              Type <span className="font-mono">1234</span> to mark this task as completed.
            </p>

            <input
              type="number"
              inputMode="numeric"
              className="w-full border rounded px-3 py-2 mb-2 outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="1234"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />

            {error && <p className="text-sm text-red-600 mb-2">{error}</p>}

            <div className="flex justify-end gap-2">
              <button onClick={closeModal} className="px-3 py-2 rounded border">
                Cancel
              </button>
              <button
                onClick={submitCode}
                className="px-3 py-2 rounded bg-green-600 text-white font-semibold"
              >
                Verify & Complete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

TaskCard.propTypes = {
  id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  title: PropTypes.string.isRequired,
  description: PropTypes.string,
  contact_number: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  startDate: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]).isRequired,
  endDate: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date), PropTypes.oneOf([null])]),
  status: PropTypes.string.isRequired,
  assignee: PropTypes.string,
  priority: PropTypes.string,
  work: PropTypes.string,
};

export default TaskCard;
