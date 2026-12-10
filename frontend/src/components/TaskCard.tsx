import React from 'react';
import { Calendar, Trash2, Edit3, ArrowLeft, ArrowRight, UserCheck, BellRing } from 'lucide-react';
import { Task, TaskStatus } from '../types';

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: number) => void;
  onMoveStatus: (id: number, newStatus: TaskStatus) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onEdit,
  onDelete,
  onMoveStatus,
}) => {
  const priorityStyles = {
    low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    medium: 'bg-amber-50 text-amber-700 border-amber-200',
    high: 'bg-rose-50 text-rose-700 border-rose-200',
  };

  const formattedDate = task.due_date
    ? new Date(task.due_date).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      })
    : null;

  const isOverdueOrToday =
    task.due_date &&
    task.status !== 'done' &&
    task.due_date.slice(0, 10) <= new Date().toISOString().slice(0, 10);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition-shadow group flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`text-[11px] font-semibold tracking-wide uppercase px-2 py-0.5 rounded border ${
                priorityStyles[task.priority]
              }`}
            >
              {task.priority}
            </span>
            {task.reminder_sent === 1 && (
              <span
                className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200"
                title="Due date reminder sent"
              >
                <BellRing className="w-2.5 h-2.5" />
                Reminded
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => onEdit(task)}
              className="p-1 text-slate-400 hover:text-indigo-600 rounded hover:bg-slate-50 transition-colors"
              title="Edit Task"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onDelete(task.id)}
              className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-slate-50 transition-colors"
              title="Delete Task"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <h3 className="text-sm font-semibold text-slate-900 leading-snug line-clamp-2">
          {task.title}
        </h3>

        {task.description && (
          <p className="text-xs text-slate-500 mt-1 line-clamp-3 leading-relaxed">
            {task.description}
          </p>
        )}

        {task.assigned_user_name && (
          <div className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
            <UserCheck className="w-3 h-3 text-indigo-500" />
            <span>{task.assigned_user_name}</span>
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
        <div className="flex items-center text-xs">
          {formattedDate ? (
            <span
              className={`flex items-center gap-1 font-medium ${
                isOverdueOrToday ? 'text-rose-600' : 'text-slate-400'
              }`}
            >
              <Calendar className="w-3 h-3" />
              <span>{formattedDate}</span>
            </span>
          ) : (
            <span className="text-[11px] text-slate-400">No deadline</span>
          )}
        </div>

        {/* Quick status transition buttons */}
        <div className="flex items-center gap-1">
          {task.status !== 'todo' && (
            <button
              onClick={() =>
                onMoveStatus(
                  task.id,
                  task.status === 'done' ? 'in_progress' : 'todo'
                )
              }
              className="p-1 rounded bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors"
              title="Move backward"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          )}

          {task.status !== 'done' && (
            <button
              onClick={() =>
                onMoveStatus(
                  task.id,
                  task.status === 'todo' ? 'in_progress' : 'done'
                )
              }
              className="p-1 rounded bg-slate-50 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 transition-colors"
              title="Move forward"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
