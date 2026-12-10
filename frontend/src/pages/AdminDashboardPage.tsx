import React, { useState, useEffect, useCallback } from 'react';
import { Header } from '../components/Header';
import { StatsCards } from '../components/StatsCards';
import { FilterBar } from '../components/FilterBar';
import { KanbanBoard } from '../components/KanbanBoard';
import { TaskModal } from '../components/TaskModal';
import { useAuth } from '../context/AuthContext';
import { adminApi, notificationApi, taskApi } from '../services/api';
import {
  CreateTaskDTO,
  NotificationItem,
  Task,
  TaskStatus,
  UserRole,
  UserWithStats,
} from '../types';
import { useDebounce } from '../hooks/useDebounce';
import {
  AlertCircle,
  BellRing,
  LayoutGrid,
  RefreshCw,
  UserPlus,
  Users,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

export const AdminDashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'board' | 'users'>('board');

  // Tasks & Filters
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<UserWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('all');
  const [assignedToFilter, setAssignedToFilter] = useState('all');
  const debouncedSearch = useDebounce(search, 300);

  // Notifications
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [reminderBanner, setReminderBanner] = useState<string | null>(null);
  const [runningReminders, setRunningReminders] = useState(false);

  // Task Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Add User Form State
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('member');
  const [creatingUser, setCreatingUser] = useState(false);
  const [userFormMsg, setUserFormMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await notificationApi.getNotifications();
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch {
      // ignore transient notification polling errors
    }
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      const list = await adminApi.getUsers();
      setUsers(list);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load team users';
      setError(msg);
    }
  }, []);

  const loadTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await taskApi.getTasks(debouncedSearch, priority, assignedToFilter);
      setTasks(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load tasks';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, priority, assignedToFilter]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    loadUsers();
    loadNotifications();
  }, [loadUsers, loadNotifications]);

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
        loadUsers();
      } catch (err) {
        setTasks(previousTasks);
        throw err;
      }
    } else {
      const created = await taskApi.createTask(dto);
      setTasks((prev) => [created, ...prev]);
      loadUsers();
    }
  };

  const handleMoveStatus = async (id: number, newStatus: TaskStatus) => {
    const previousTasks = [...tasks];
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: newStatus } : t)));
    try {
      await taskApi.updateTask(id, { status: newStatus });
      loadUsers();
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
      loadUsers();
    } catch {
      setTasks(previousTasks);
      alert('Failed to delete task from server.');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormMsg(null);
    try {
      setCreatingUser(true);
      await adminApi.createUser({
        name: newName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        role: newRole,
      });
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setNewRole('member');
      setUserFormMsg({ type: 'ok', text: 'Team member created successfully!' });
      await loadUsers();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create user';
      setUserFormMsg({ type: 'err', text: msg });
    } finally {
      setCreatingUser(false);
    }
  };

  const handleToggleUserStatus = async (target: UserWithStats) => {
    try {
      await adminApi.toggleUserStatus(target.id, target.is_active !== 1);
      await loadUsers();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update status';
      alert(msg);
    }
  };

  const handleRunReminders = async () => {
    try {
      setRunningReminders(true);
      const res = await adminApi.triggerReminders();
      setReminderBanner(
        res.remindersCreated > 0
          ? `Scheduled reminder check complete: sent ${res.remindersCreated} new due-date reminder(s)!`
          : 'Scheduled reminder check complete: no new due tasks needing reminders right now.'
      );
      await loadTasks();
      await loadNotifications();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to trigger reminders';
      setError(msg);
    } finally {
      setRunningReminders(false);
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

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Admin Sub-Navigation & Cron Trigger Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex p-1 bg-slate-200/70 rounded-xl w-fit">
            <button
              onClick={() => setActiveTab('board')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'board'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              Master Task Board
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'users'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-4 h-4" />
              User Management ({users.length})
            </button>
          </div>

          <button
            onClick={handleRunReminders}
            disabled={runningReminders}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 w-fit"
            title="Runs the same due-date check executed hourly by Cloudflare Cron Triggers"
          >
            <BellRing className="w-4 h-4 text-amber-600" />
            {runningReminders ? 'Checking Due Tasks...' : 'Run Reminder Cron Check'}
          </button>
        </div>

        {reminderBanner && (
          <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-medium flex items-center justify-between">
            <span>{reminderBanner}</span>
            <button
              onClick={() => setReminderBanner(null)}
              className="text-indigo-600 hover:text-indigo-900 font-bold px-2"
            >
              Dismiss
            </button>
          </div>
        )}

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

        {activeTab === 'board' ? (
          <>
            {/* Analytics Summary Row */}
            <StatsCards tasks={tasks} />

            {/* Team Workload Overview */}
            {users.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                  Team Workload Overview
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {users.map((member) => (
                    <div
                      key={member.id}
                      onClick={() =>
                        setAssignedToFilter(
                          assignedToFilter === String(member.id) ? 'all' : String(member.id)
                        )
                      }
                      className={`p-3 rounded-xl border cursor-pointer transition-all ${
                        assignedToFilter === String(member.id)
                          ? 'border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-500'
                          : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/70'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-slate-900 truncate">{member.name}</p>
                        <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                          {member.role}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-600">
                        <span>Total: <strong>{member.total_tasks}</strong></span>
                        <span className="text-amber-700">To Do: {member.todo_tasks || 0}</span>
                        <span className="text-emerald-700">Done: {member.done_tasks || 0}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Search & Filter Bar */}
            <FilterBar
              search={search}
              onSearchChange={setSearch}
              priority={priority}
              onPriorityChange={setPriority}
              assignedTo={assignedToFilter}
              onAssignedToChange={setAssignedToFilter}
              users={users}
              onClearFilters={() => {
                setSearch('');
                setPriority('all');
                setAssignedToFilter('all');
              }}
              filteredCount={tasks.length}
              totalCount={tasks.length}
            />

            {/* Master Kanban Board */}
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
          </>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Add Team Member Form */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <UserPlus className="w-5 h-5 text-indigo-600" />
                <h2 className="text-base font-bold text-slate-900">Add Team Member</h2>
              </div>

              {userFormMsg && (
                <div
                  className={`mb-4 p-3 rounded-xl text-xs border ${
                    userFormMsg.type === 'ok'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-rose-50 border-rose-200 text-rose-700'
                  }`}
                >
                  {userFormMsg.text}
                </div>
              )}

              <form onSubmit={handleCreateUser} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., Kasun Perera"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="kasun@taskflow.dev"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Temporary Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Role
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={creatingUser}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-sm transition-colors disabled:opacity-50"
                >
                  {creatingUser ? 'Creating...' : 'Create User Account'}
                </button>
              </form>
            </div>

            {/* Users Table */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Team Directory</h2>
                <span className="text-xs text-slate-500">{users.length} accounts</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">User</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Tasks</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{u.name}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                              u.role === 'admin'
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {u.total_tasks} total ({u.done_tasks || 0} done)
                        </td>
                        <td className="py-3 px-4">
                          {u.is_active === 1 ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600">
                              <XCircle className="w-3.5 h-3.5" /> Inactive
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {u.id !== user.id ? (
                            <button
                              onClick={() => handleToggleUserStatus(u)}
                              className={`text-xs font-semibold px-3 py-1 rounded-lg border transition-colors ${
                                u.is_active === 1
                                  ? 'border-rose-200 text-rose-600 hover:bg-rose-50'
                                  : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                              }`}
                            >
                              {u.is_active === 1 ? 'Deactivate' : 'Activate'}
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">Current Admin</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      <TaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSaveTask}
        taskToEdit={editingTask}
        users={users}
        isAdmin={true}
      />
    </div>
  );
};
