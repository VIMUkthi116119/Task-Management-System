import { Hono } from 'hono';
import { AppVariables, Env, NotificationItem } from '../types';
import { authMiddleware } from '../middleware/auth';

const notificationRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

notificationRoutes.use('*', authMiddleware);

// GET /api/notifications - Fetch notifications for the logged-in user
notificationRoutes.get('/', async (c) => {
  const user = c.get('user');

  const { results } = await c.env.DB.prepare(
    `SELECT * FROM notifications
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT 30`
  )
    .bind(user.id)
    .all<NotificationItem>();

  const notifications = results || [];
  const unreadCount = notifications.filter((n) => n.is_read === 0).length;

  return c.json({
    success: true,
    data: {
      notifications,
      unreadCount,
    },
  }, 200);
});

// PATCH /api/notifications/read-all - Mark all notifications as read
notificationRoutes.patch('/read-all', async (c) => {
  const user = c.get('user');

  await c.env.DB.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0')
    .bind(user.id)
    .run();

  return c.json({
    success: true,
    message: 'All notifications marked as read',
  }, 200);
});

// PATCH /api/notifications/:id/read - Mark single notification as read
notificationRoutes.patch('/:id/read', async (c) => {
  const user = c.get('user');
  const id = parseInt(c.req.param('id'), 10);
  if (isNaN(id)) {
    return c.json({ success: false, error: 'Invalid notification ID' }, 400);
  }

  const updated = await c.env.DB.prepare(
    `UPDATE notifications SET is_read = 1
     WHERE id = ? AND user_id = ?
     RETURNING *`
  )
    .bind(id, user.id)
    .first<NotificationItem>();

  if (!updated) {
    return c.json({ success: false, error: 'Notification not found' }, 404);
  }

  return c.json({
    success: true,
    data: updated,
  }, 200);
});

export default notificationRoutes;
