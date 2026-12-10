import { Hono } from 'hono';
import { AppVariables, CreateUserDTO, Env, PublicUser, UserRole } from '../types';
import { adminMiddleware, authMiddleware } from '../middleware/auth';
import { hashPassword } from '../utils/crypto';
import { runScheduledReminders } from '../services/reminders';

const adminRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

// All admin routes require authentication + admin role
adminRoutes.use('*', authMiddleware, adminMiddleware);

// GET /api/admin/users - List all users with task workload stats
adminRoutes.get('/users', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT
       u.id,
       u.name,
       u.email,
       u.role,
       u.is_active,
       u.created_at,
       COUNT(t.id) AS total_tasks,
       SUM(CASE WHEN t.status = 'todo' THEN 1 ELSE 0 END) AS todo_tasks,
       SUM(CASE WHEN t.status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress_tasks,
       SUM(CASE WHEN t.status = 'done' THEN 1 ELSE 0 END) AS done_tasks
     FROM users u
     LEFT JOIN tasks t ON t.assigned_to = u.id
     GROUP BY u.id
     ORDER BY u.created_at DESC`
  ).all();

  return c.json({
    success: true,
    data: results || [],
  }, 200);
});

// POST /api/admin/users - Create a new team member or admin
adminRoutes.post('/users', async (c) => {
  let body: CreateUserDTO;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ success: false, error: 'Invalid JSON payload' }, 400);
  }

  const name = body.name?.trim();
  const email = body.email?.trim().toLowerCase();
  const password = body.password;
  const role: UserRole = body.role === 'admin' ? 'admin' : 'member';

  if (!name || !email || !password || password.length < 6) {
    return c.json(
      { success: false, error: 'Name, valid email, and password (min 6 chars) are required' },
      400
    );
  }

  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE LOWER(email) = ?')
    .bind(email)
    .first();
  if (existing) {
    return c.json({ success: false, error: 'A user with this email already exists' }, 409);
  }

  const passwordHash = await hashPassword(password);

  const created = await c.env.DB.prepare(
    `INSERT INTO users (name, email, password_hash, role, is_active, created_at)
     VALUES (?, ?, ?, ?, 1, datetime('now'))
     RETURNING id, name, email, role, is_active, created_at`
  )
    .bind(name, email, passwordHash, role)
    .first<PublicUser>();

  return c.json({
    success: true,
    data: created,
  }, 201);
});

// PATCH /api/admin/users/:id/status - Activate or deactivate a user
adminRoutes.patch('/users/:id/status', async (c) => {
  const id = parseInt(c.req.param('id'), 10);
  if (isNaN(id)) {
    return c.json({ success: false, error: 'Invalid user ID' }, 400);
  }

  const currentUser = c.get('user');
  if (currentUser.id === id) {
    return c.json({ success: false, error: 'You cannot deactivate your own admin account' }, 400);
  }

  let body: { is_active: boolean | number };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ success: false, error: 'Invalid JSON payload' }, 400);
  }

  const isActive = body.is_active ? 1 : 0;

  const updated = await c.env.DB.prepare(
    `UPDATE users SET is_active = ? WHERE id = ?
     RETURNING id, name, email, role, is_active, created_at`
  )
    .bind(isActive, id)
    .first<PublicUser>();

  if (!updated) {
    return c.json({ success: false, error: 'User not found' }, 404);
  }

  return c.json({
    success: true,
    data: updated,
  }, 200);
});

// POST /api/admin/trigger-reminders - Manually trigger the due-date reminder engine
adminRoutes.post('/trigger-reminders', async (c) => {
  const result = await runScheduledReminders(c.env.DB);
  return c.json({
    success: true,
    data: result,
  }, 200);
});

export default adminRoutes;
