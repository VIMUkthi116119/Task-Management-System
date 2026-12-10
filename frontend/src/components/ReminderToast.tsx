import React from 'react';
import { BellRing, Check, X } from 'lucide-react';
import { NotificationItem } from '../types';

interface ReminderToastProps {
  toasts: NotificationItem[];
  onDismiss: (id: number) => void;
  onMarkAsRead: (id: number) => Promise<void>;
}

export const ReminderToast: React.FC<ReminderToastProps> = ({
  toasts,
  onDismiss,
  onMarkAsRead,
}) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 w-[calc(100%-2.5rem)] max-w-sm pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto bg-white border-l-4 border-l-amber-500 border border-slate-200 rounded-xl shadow-xl shadow-slate-900/10 p-4 flex items-start gap-3 animate-in slide-in-from-right-5 fade-in duration-200"
        >
          <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0">
            <BellRing className="w-4 h-4" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                Due Date Reminder
              </p>
              <button
                onClick={() => onDismiss(toast.id)}
                className="text-slate-400 hover:text-slate-600 p-0.5 rounded hover:bg-slate-100 transition-colors"
                title="Dismiss popup"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-xs text-slate-700 mt-1 leading-relaxed">
              {toast.message}
            </p>

            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span className="text-[10px] text-slate-400">
                {new Date(toast.created_at + 'Z').toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
              <button
                onClick={() => onMarkAsRead(toast.id)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 px-2 py-1 rounded-md bg-indigo-50 hover:bg-indigo-100 transition-colors"
              >
                <Check className="w-3 h-3" />
                Mark as Read
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
