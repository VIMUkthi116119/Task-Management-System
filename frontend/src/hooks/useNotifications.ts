import { useState, useEffect, useCallback, useRef } from 'react';
import { notificationApi } from '../services/api';
import { NotificationItem } from '../types';

export function useNotifications(pollIntervalMs: number = 30000) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState<NotificationItem[]>([]);
  const shownIdsRef = useRef<Set<number>>(new Set());

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await notificationApi.getNotifications();
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);

      // Show side popup for unread notifications not yet popped up in this session
      const newUnread = res.notifications.filter(
        (n) => n.is_read === 0 && !shownIdsRef.current.has(n.id)
      );

      if (newUnread.length > 0) {
        newUnread.forEach((n) => shownIdsRef.current.add(n.id));
        setToasts((prev) => [...newUnread.slice(0, 3), ...prev].slice(0, 3));
      }
    } catch {
      // Ignore transient network errors during background polling
    }
  }, []);

  useEffect(() => {
    refreshNotifications();
    const timer = setInterval(refreshNotifications, pollIntervalMs);
    return () => clearInterval(timer);
  }, [refreshNotifications, pollIntervalMs]);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const markAsRead = useCallback(async (id: number) => {
    await notificationApi.markAsRead(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
    await refreshNotifications();
  }, [refreshNotifications]);

  const markAllAsRead = useCallback(async () => {
    await notificationApi.markAllAsRead();
    setToasts([]);
    await refreshNotifications();
  }, [refreshNotifications]);

  return {
    notifications,
    unreadCount,
    toasts,
    dismissToast,
    markAsRead,
    markAllAsRead,
    refreshNotifications,
  };
}
