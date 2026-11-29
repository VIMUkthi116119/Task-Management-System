import { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { StatsCards } from './components/StatsCards';
import { FilterBar } from './components/FilterBar';
import { KanbanBoard } from './components/KanbanBoard';
import { TaskModal } from './components/TaskModal';
import { taskApi } from './services/api';
import { CreateTaskDTO, Task, TaskStatus } from './types';
import { useDebounce } from './hooks/useDebounce';
import { AlertCircle, RefreshCw } from 'lucide-react';

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('all');
  const debouncedSearch = useDebounce(search, 300);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Fetch tasks
  const loadTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await taskApi.getTasks(debouncedSearch, priority);
      setTasks(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load tasks. Check if backend is running.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, priority]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  // Create or Update task
  const handleSaveTask = async (dto: CreateTaskDTO) => {
    if (editingTask) {
      // Optimistic update
      const previousTasks = [...tasks];
      setTasks((prev) =>
        prev.map((t) => (t.id === editingTask.id ? { ...t, ...dto, updated_at: new Date().toISOString() } : t))
      );
      try {
        const updated = await taskApi.updateTask(editingTask.id, dto);
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      } catch (err: any) {
        setTasks(previousTasks); // Revert on failure
        throw err;
      }
    } else {
      // Create new
      const created = await taskApi.createTask(dto);
      setTasks((prev) => [created, ...prev]);
    }
  };

  // Move status with Optimistic UI updates
  const handleMoveStatus = async (id: number, newStatus: TaskStatus) => {
    const previousTasks = [...tasks];

    // 1. Instant local state update
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: newStatus } : t))
    );

    // 2. Call backend in background
    try {
      await taskApi.updateTask(id, { status: newStatus });
    } catch (err) {
      console.error('Failed to move task status, reverting...', err);
      // Revert if API failed
      setTasks(previousTasks);
      alert('Could not update task status on server. Reverted.');
    }
  };

  // Delete task with Optimistic UI update
  const handleDeleteTask = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;

    const previousTasks = [...tasks];
    setTasks((prev) => prev.filter((t) => t.id !== id));

    try {
      await taskApi.deleteTask(id);
    } catch (err) {
      console.error('Failed to delete task, reverting...', err);
      setTasks(previousTasks);
      alert('Failed to delete task from server.');
    }
  };

  const openCreateModal = () => {
    setEditingTask(null);
    setIsModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setIsModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Header */}
      <Header onOpenCreateModal={openCreateModal} />

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Error notification banner if backend is unreachable */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-between text-sm shadow-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={loadTasks}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-rose-200 rounded-lg text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* Analytics Summary Row */}
        <StatsCards tasks={tasks} />

        {/* Search & Filter Bar */}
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

        {/* 3-Column Kanban Board */}
        <KanbanBoard
          tasks={tasks}
          loading={loading}
          onEditTask={openEditModal}
          onDeleteTask={handleDeleteTask}
          onMoveStatus={handleMoveStatus}
        />
      </main>

      {/* Create / Edit Modal */}
      <TaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSaveTask}
        taskToEdit={editingTask}
      />
    </div>
  );
}
