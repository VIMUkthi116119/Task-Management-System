import React from 'react';
import { Task, TaskStatus } from '../types';
import { TaskCard } from './TaskCard';
import { CircleDot, Clock, CheckCircle } from 'lucide-react';

interface KanbanBoardProps {
  tasks: Task[];
  loading: boolean;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: number) => void;
  onMoveStatus: (id: number, newStatus: TaskStatus) => void;
}

interface ColumnConfig {
  id: TaskStatus;
  label: string;
  icon: React.ElementType;
  color: string;
  badgeBg: string;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  tasks,
  loading,
  onEditTask,
  onDeleteTask,
  onMoveStatus,
}) => {
  const columns: ColumnConfig[] = [
    {
      id: 'todo',
      label: 'To Do',
      icon: CircleDot,
      color: 'text-amber-500',
      badgeBg: 'bg-amber-100 text-amber-800',
    },
    {
      id: 'in_progress',
      label: 'In Progress',
      icon: Clock,
      color: 'text-blue-500',
      badgeBg: 'bg-blue-100 text-blue-800',
    },
    {
      id: 'done',
      label: 'Done',
      icon: CheckCircle,
      color: 'text-emerald-500',
      badgeBg: 'bg-emerald-100 text-emerald-800',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
      {columns.map((col) => {
        const columnTasks = tasks.filter((t) => t.status === col.id);
        const Icon = col.icon;

        return (
          <div
            key={col.id}
            className="bg-slate-100/70 border border-slate-200/80 rounded-2xl p-4 flex flex-col min-h-[450px]"
          >
            {/* Column Header */}
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Icon className={`w-4 h-4 ${col.color}`} />
                <h2 className="font-semibold text-slate-800 text-sm">{col.label}</h2>
              </div>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${col.badgeBg}`}>
                {columnTasks.length}
              </span>
            </div>

            {/* Column Body */}
            {loading ? (
              <div className="space-y-3 py-2">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-28 bg-white/70 animate-pulse rounded-xl border border-slate-200"
                  />
                ))}
              </div>
            ) : columnTasks.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
                <p className="text-xs font-medium">No tasks in {col.label}</p>
                <p className="text-[11px] text-slate-400 mt-1">Move or create tasks to see them here.</p>
              </div>
            ) : (
              <div className="space-y-3 flex-1 overflow-y-auto max-h-[calc(100vh-340px)] pr-1">
                {columnTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onEdit={onEditTask}
                    onDelete={onDeleteTask}
                    onMoveStatus={onMoveStatus}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
