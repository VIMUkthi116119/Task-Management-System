import React, { useState, useEffect, useCallback } from 'react';
import { Header } from '../components/Header';
import { StatsCards } from '../components/StatsCards';
import { FilterBar } from '../components/FilterBar';
import { KanbanBoard } from '../components/KanbanBoard';
import { TaskModal } from '../components/TaskModal';
import { useAuth } from '../context/AuthContext';
import { notificationApi, taskApi } from '../services/api';
import { CreateTaskDTO, NotificationItem, Task, TaskStatus } from '../types';
import { useDebounce } from '../hooks/useDebounce';
import { AlertCircle, RefreshCw } from 'lucide-react';

export const MemberDashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('all');
  const debouncedSearch = useDebounce(search, 300);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await notificationApi.getNotifications();
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch {
      // ignore transient errors
    }
  }, []);

  const loadTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await taskApi.getTasks(debouncedSearch, priority);
      setTasks(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load tasks';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, priority]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleSaveTask = async (dto: CreateTaskDTO) => {
    if (editingTask) {
      const previousTasks = [...tasks];
      setTasks((prev) =>
        prev.map((t) =>
          t.id === editingTask.id ? { ...t, ...dto, updated_at: new Date().toISOString() } : t
        )
      );
      try {
        const updated = await taskApi.updateTask(editingTask.id, dto);
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      } catch (err) {
        setTasks(previousTasks);
        throw err;
      }
    } else {
      const created = await taskApi.createTask(dto);
      setTasks((prev) => [created, ...prev]);
    }
  };

  const handleMoveStatus = async (id: number, newStatus: TaskStatus) => {
    const previousTasks = [...tasks];
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: newStatus } : t)));
    try {
      await taskApi.updateTask(id, { status: newStatus });
    } catch {
      setTasks(previousTasks);
      alert('Could not update task status on server. Reverted.');
    }
  };

  const handleDeleteTask = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    const previousTasks = [...tasks];
    setTasks((prev) => prev.filter((t) => t.id !== id));
    try {
      await taskApi.deleteTask(id);
    } catch {
      setTasks(previousTasks);
      alert('Failed to delete task from server.');
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header
        user={user}
        onOpenCreateModal={() => {
          setEditingTask(null);
          setIsModalOpen(true);
        }}
        onLogout={logout}
        notifications={notifications}
        unreadCount={unreadCount}
        onMarkAsRead={async (id) => {
          await notificationApi.markAsRead(id);
          await loadNotifications();
        }}
        onMarkAllAsRead={async () => {
          await notificationApi.markAllAsRead();
          await loadNotifications();
        }}
        onRefreshNotifications={loadNotifications}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-between text-sm shadow-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={loadTasks}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-rose-200 rounded-lg text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        <StatsCards tasks={tasks} />

        <FilterBar
          search={search}
          onSearchChange={setSearch}
          priority={priority}
          onPriorityChange={setPriority}
          onClearFilters={() => {
            setSearch('');
            setPriority('all');
          }}
          filteredCount={tasks.length}
          totalCount={tasks.length}
        />

        <KanbanBoard
          tasks={tasks}
          loading={loading}
          onEditTask={(t) => {
            setEditingTask(t);
            setIsModalOpen(true);
          }}
          onDeleteTask={handleDeleteTask}
          onMoveStatus={handleMoveStatus}
        />
      </main>

      <TaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSaveTask}
        taskToEdit={editingTask}
      />
    </div>
  );
};
