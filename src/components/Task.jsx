import React from 'react';
import PropTypes from 'prop-types';
import { useDispatch } from 'react-redux';
import { toggleTaskCompleted, removeTask, updateTask } from '../store/taskSlice';

const fmtDate = (v) => {
  if (!v) return '—';
  const d = v instanceof Date ? v : new Date(v);
  return isNaN(d.getTime()) ? '—' : d.toLocaleDateString();
};

/**
 * Responsive Task card/list item
 * - Mobile-first layout stacks details and controls vertically
 * - On md+ screens it becomes a compact horizontal card
 */
const Task = ({
  id,
  title,
  completed,
  description,
  startDate,
  endDate,
  status,
  assignee,
  priority,
}) => {
  const dispatch = useDispatch();

  const handleToggleCompleted = () => dispatch(toggleTaskCompleted(id));
  const handleRemoveTask = () => dispatch(removeTask(id));
  const handleUpdateTask = (field, value) => dispatch(updateTask({ id, [field]: value }));

  return (
    <li className="bg-white border rounded-2xl p-4 shadow-sm flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
      {/* left column: checkbox + title */}
      <div className="flex items-start md:items-center gap-3 w-full md:w-1/3">
        <label className="flex items-center gap-3 w-full">
          <input
            type="checkbox"
            checked={!!completed}
            onChange={handleToggleCompleted}
            aria-label={`Toggle ${title} completed`}
            className="h-5 w-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />

          <div className="flex-1">
            <div className={`text-sm font-semibold truncate ${completed ? 'line-through text-gray-400' : 'text-gray-900'}`}>
              {title}
            </div>
            <div className="text-xs text-gray-500 mt-1 truncate">{description}</div>
          </div>
        </label>
      </div>

      {/* middle column: dates & status */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 md:gap-4 w-full md:w-1/3">
        <div className="text-xs text-gray-500">
          <div>Start: <span className="text-sm text-gray-700">{fmtDate(startDate)}</span></div>
          <div>End: <span className="text-sm text-gray-700">{fmtDate(endDate)}</span></div>
        </div>

        <select
          value={status || 'Pending'}
          onChange={(e) => handleUpdateTask('status', e.target.value)}
          className="mt-2 sm:mt-0 px-2 py-1 border rounded-md text-sm bg-white"
          aria-label={`Change status for ${title}`}
        >
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="Deployed">Deployed</option>
          <option value="Deferred">Deferred</option>
        </select>
      </div>

      {/* right column: assignee, priority, actions */}
      <div className="flex items-center gap-2 justify-between w-full md:w-1/3">
        <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-2">
          <input
            type="text"
            value={assignee || ''}
            onChange={(e) => handleUpdateTask('assignee', e.target.value)}
            placeholder="Assignee"
            className="px-2 py-1 border rounded-md text-sm w-full sm:w-40"
            aria-label={`Edit assignee for ${title}`}
          />

          <select
            value={priority || ''}
            onChange={(e) => handleUpdateTask('priority', e.target.value)}
            className="px-2 py-1 border rounded-md text-sm w-full sm:w-28"
            aria-label={`Change priority for ${title}`}
          >
            <option value="">Priority</option>
            <option value="P0">P0</option>
            <option value="P1">P1</option>
            <option value="P2">P2</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleUpdateTask('completed', true)}
            title="Mark completed"
            className="px-3 py-1 text-xs bg-green-600 text-white rounded-md hover:bg-green-700"
          >
            Done
          </button>

          <button
            onClick={handleRemoveTask}
            title="Remove task"
            className="px-3 py-1 text-xs bg-rose-500 text-white rounded-md hover:bg-rose-600"
          >
            Remove
          </button>
        </div>
      </div>
    </li>
  );
};

Task.propTypes = {
  id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  title: PropTypes.string.isRequired,
  completed: PropTypes.bool,
  description: PropTypes.string,
  startDate: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
  endDate: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date), PropTypes.oneOf([null])]),
  status: PropTypes.string,
  assignee: PropTypes.string,
  priority: PropTypes.string,
};

Task.defaultProps = {
  completed: false,
  description: '',
  startDate: null,
  endDate: null,
  status: 'Pending',
  assignee: '',
  priority: '',
};

export default Task;
