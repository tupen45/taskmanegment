import { GrTask } from "react-icons/gr";
import {
  MdDashboard,
  MdOutlineTaskAlt,
  MdAddTask,
  MdPendingActions,
  MdCloudDone,
  MdOutlineAccessTimeFilled,
  MdQueryStats,
} from "react-icons/md";
import { GrInProgress } from "react-icons/gr";
import { Link } from "react-router-dom";
import { BsPerson } from "react-icons/bs";

const Sidebar = () => {
  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden sm:flex bg-indigo-500 min-h-screen w-[19rem] flex-col gap-4 roboto-regular">
        <div className="flex items-center gap-2 justify-center h-16 text-white text-2xl font-bold mt-6">
          <GrTask />
          <span>Task Manager</span>
        </div>

        <nav className="flex gap-10 justify-start">
          <ul className="py-6 flex flex-col justify-start">
            <Item link="/" icon={<MdDashboard />} label="Dashboard" />
            <Item link="/completeTask" icon={<MdOutlineTaskAlt />} label="Completed Tasks" />
            <Item link="/pendingTask" icon={<MdPendingActions />} label="Pending Tasks" />
            <Item link="/inProgressTask" icon={<GrInProgress />} label="In Progress Tasks" />
            <Item link="/deployedTask" icon={<MdCloudDone />} label="Deployed Tasks" />
            <Item link="/deferredTask" icon={<MdOutlineAccessTimeFilled />} label="Deferred Tasks" />
            <Item link="/addTask" icon={<MdAddTask />} label="Add New Tasks" />
            <Item link="/AllTask" icon={<MdQueryStats />} label="Task Stats" />
            <Item link="/Employee" icon={<BsPerson />} label="Employees" />
          </ul>
        </nav>
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="sm:hidden fixed bottom-0 left-0 w-full bg-indigo-500 py-3 px-2 shadow-lg z-50">
        {/* make it horizontally scrollable if items overflow on tiny screens */}
        <div className="flex items-center text-white text-xl overflow-x-auto">
          {/* use flex-1 so items share space instead of w-full */}
          <MobileItem link="/" icon={<MdDashboard />} label="Dashboard" />
          <MobileItem link="/completeTask" icon={<MdOutlineTaskAlt />} label="Completed" />
          <MobileItem link="/pendingTask" icon={<MdPendingActions />} label="Pending" />
          <MobileItem link="/inProgressTask" icon={<GrInProgress />} label="InProgress" />
          <MobileItem link="/addTask" icon={<MdAddTask />} label="Add" />
          <MobileItem link="/AllTask" icon={<MdQueryStats />} label="Stats" />
          <MobileItem link="/Employee" icon={<BsPerson />} label="Employees" />
        </div>
      </div>
    </>
  );
};

/* Desktop Menu Items */
const Item = ({ link, icon, label }) => (
  <Link
    to={link}
    className="px-6 py-4 font-semibold text-lg text-gray-200 hover:text-white cursor-pointer flex justify-start items-center gap-3"
  >
    <span className="text-2xl">{icon}</span>
    <span>{label}</span>
  </Link>
);

/* Mobile Bottom Icons — flex-1 so all icons fit and are clickable */
const MobileItem = ({ link, icon, label }) => (
  <Link
    to={link}
    className="flex-1 flex flex-col items-center justify-center text-gray-200 hover:text-white min-w-[56px] px-2"
    aria-label={label}
    title={label}
  >
    <span className="text-2xl">{icon}</span>
    {/* small label (optional on tiny screens) */}
    <span className="text-[10px] mt-0.5 hidden sm:block">{label}</span>
  </Link>
);

export default Sidebar;
