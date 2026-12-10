import React from 'react';
import { Plus, CheckSquare, Zap, LogOut, ShieldCheck, User as UserIcon } from 'lucide-react';
import { NotificationItem, User } from '../types';
import { NotificationBell } from './NotificationBell';

interface HeaderProps {
  user: User;
  onOpenCreateModal: () => void;
  onLogout: () => void;
  notifications: NotificationItem[];
  unreadCount: number;
  onMarkAsRead: (id: number) => Promise<void>;
  onMarkAllAsRead: () => Promise<void>;
  onRefreshNotifications: () => Promise<void>;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  onOpenCreateModal,
  onLogout,
  notifications,
  unreadCount,
  onMarkAsRead,
  onMarkAllAsRead,
  onRefreshNotifications,
}) => {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-100">
            <CheckSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">TaskFlow Edge</h1>
              <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold tracking-wide uppercase px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                <Zap className="w-3 h-3 text-amber-500 fill-amber-500" /> Cloudflare D1
              </span>
            </div>
            <p className="text-xs text-slate-500 hidden sm:block">
              {user.role === 'admin' ? 'Admin Control Panel & Team Board' : 'My Assigned Tasks Workspace'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* User Identity Pill */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
            {user.role === 'admin' ? (
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
            ) : (
              <UserIcon className="w-4 h-4 text-slate-500" />
            )}
            <div className="text-left leading-tight">
              <p className="text-xs font-semibold text-slate-800">{user.name}</p>
              <p className="text-[10px] uppercase tracking-wider font-bold text-indigo-600">
                {user.role}
              </p>
            </div>
          </div>

          {/* Notification Bell */}
          <NotificationBell
            notifications={notifications}
            unreadCount={unreadCount}
            onMarkAsRead={onMarkAsRead}
            onMarkAllAsRead={onMarkAllAsRead}
            onRefresh={onRefreshNotifications}
          />

          {/* Create Task Button */}
          <button
            onClick={onOpenCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg text-sm transition-all shadow-sm shadow-indigo-200 hover:shadow"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">New Task</span>
          </button>

          {/* Logout Button */}
          <button
            onClick={onLogout}
            className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
