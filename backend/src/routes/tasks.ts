import { Hono } from 'hono';
import { AppVariables, CreateTaskDTO, Env, Task, TaskPriority, TaskStatus, UpdateTaskDTO } from '../types';
import { authMiddleware } from '../middleware/auth';

const taskRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

taskRoutes.use('*', authMiddleware);

const TASK_SELECT_SQL = `
  SELECT
    t.*,
    u.name AS assigned_user_name,
    u.email AS assigned_user_email
  FROM tasks t
  LEFT JOIN users u ON t.assigned_to = u.id
`;

// GET /api/tasks - Admin sees all tasks; Member sees tasks assigned to them
taskRoutes.get('/', async (c) => {
  const currentUser = c.get('user');
  const search = c.req.query('search')?.trim();
  const priority = c.req.query('priority')?.trim();
  const assignedToParam = c.req.query('assigned_to')?.trim();

  let query = `${TASK_SELECT_SQL} WHERE 1=1`;
  const params: (string | number)[] = [];

  if (currentUser.role !== 'admin') {
    query += ' AND t.assigned_to = ?';
    params.push(currentUser.id);
  } else if (assignedToParam && assignedToParam !== 'all') {
    if (assignedToParam === 'unassigned') {
      query += ' AND t.assigned_to IS NULL';
    } else {
      const assignedId = parseInt(assignedToParam, 10);
      if (!isNaN(assignedId)) {
        query += ' AND t.assigned_to = ?';
        params.push(assignedId);
      }
    }
  }

  if (search) {
    query += ' AND (t.title LIKE ? OR t.description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  if (priority && ['low', 'medium', 'high'].includes(priority)) {
    query += ' AND t.priority = ?';
    params.push(priority);
  }

  query += ' ORDER BY t.created_at DESC';

  const stmt = c.env.DB.prepare(query);
  const boundStmt = params.length > 0 ? stmt.bind(...params) : stmt;
  const { results } = await boundStmt.all<Task>();

  return c.json({
    success: true,
    data: results || [],
  }, 200);
});

// POST /api/tasks - Create task (Admin can assign to anyone; Member creates for themselves)
taskRoutes.post('/', async (c) => {
  const currentUser = c.get('user');

  let body: CreateTaskDTO;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ success: false, error: 'Invalid JSON payload' }, 400);
  }

  if (!body.title || typeof body.title !== 'string' || body.title.trim().length === 0) {
    return c.json({ success: false, error: 'Title is required' }, 400);
  }

  const validStatuses: TaskStatus[] = ['todo', 'in_progress', 'done'];
  const validPriorities: TaskPriority[] = ['low', 'medium', 'high'];

  const title = body.title.trim();
  const description = body.description ? body.description.trim() : null;
  const status: TaskStatus = validStatuses.includes(body.status as TaskStatus)
    ? (body.status as TaskStatus)
    : 'todo';
  const priority: TaskPriority = validPriorities.includes(body.priority as TaskPriority)
    ? (body.priority as TaskPriority)
    : 'medium';
  const dueDate = body.due_date ? body.due_date.trim() : null;

  let assignedTo: number | null = currentUser.id;
  if (currentUser.role === 'admin') {
    assignedTo = body.assigned_to !== undefined ? body.assigned_to : null;
  }

  const inserted = await c.env.DB.prepare(
    `INSERT INTO tasks (title, description, status, priority, due_date, assigned_to, reminder_sent, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, datetime('now'), datetime('now'))
     RETURNING id`
  )
    .bind(title, description, status, priority, dueDate, assignedTo)
    .first<{ id: number }>();

  const createdTask = await c.env.DB.prepare(`${TASK_SELECT_SQL} WHERE t.id = ?`)
    .bind(inserted!.id)
    .first<Task>();

  return c.json({
    success: true,
    data: createdTask,
  }, 201);
});

// PUT /api/tasks/:id - Update task
taskRoutes.put('/:id', async (c) => {
  const currentUser = c.get('user');
  const id = parseInt(c.req.param('id'), 10);
  if (isNaN(id)) {
    return c.json({ success: false, error: 'Invalid task ID' }, 400);
  }

  let body: UpdateTaskDTO;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ success: false, error: 'Invalid JSON payload' }, 400);
  }

  const existingTask = await c.env.DB.prepare('SELECT * FROM tasks WHERE id = ?')
    .bind(id)
    .first<Task>();

  if (!existingTask) {
    return c.json({ success: false, error: 'Task not found' }, 404);
  }

  if (currentUser.role !== 'admin' && existingTask.assigned_to !== currentUser.id) {
    return c.json({ success: false, error: 'Forbidden: You can only update your assigned tasks' }, 403);
  }

  const validStatuses: TaskStatus[] = ['todo', 'in_progress', 'done'];
  const validPriorities: TaskPriority[] = ['low', 'medium', 'high'];

  const title = body.title !== undefined ? body.title.trim() : existingTask.title;
  if (title.length === 0) {
    return c.json({ success: false, error: 'Title cannot be empty' }, 400);
  }

  const description =
    body.description !== undefined
      ? body.description
        ? body.description.trim()
        : null
      : existingTask.description;
  const status =
    body.status !== undefined && validStatuses.includes(body.status) ? body.status : existingTask.status;
  const priority =
    body.priority !== undefined && validPriorities.includes(body.priority)
      ? body.priority
      : existingTask.priority;
  const dueDate =
    body.due_date !== undefined ? (body.due_date ? body.due_date.trim() : null) : existingTask.due_date;

  const assignedTo =
    currentUser.role === 'admin' && body.assigned_to !== undefined
      ? body.assigned_to
      : existingTask.assigned_to;

  // Reset reminder_sent if due date changed or assignee changed
  const shouldResetReminder =
    dueDate !== existingTask.due_date || assignedTo !== existingTask.assigned_to;
  const reminderSent = shouldResetReminder ? 0 : existingTask.reminder_sent;

  await c.env.DB.prepare(
    `UPDATE tasks
     SET title = ?, description = ?, status = ?, priority = ?, due_date = ?, assigned_to = ?, reminder_sent = ?, updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(title, description, status, priority, dueDate, assignedTo, reminderSent, id)
    .run();

  const updatedTask = await c.env.DB.prepare(`${TASK_SELECT_SQL} WHERE t.id = ?`)
    .bind(id)
    .first<Task>();

  return c.json({
    success: true,
    data: updatedTask,
  }, 200);
});

// DELETE /api/tasks/:id - Delete task
taskRoutes.delete('/:id', async (c) => {
  const currentUser = c.get('user');
  const id = parseInt(c.req.param('id'), 10);
  if (isNaN(id)) {
    return c.json({ success: false, error: 'Invalid task ID' }, 400);
  }

  const existingTask = await c.env.DB.prepare('SELECT id, assigned_to FROM tasks WHERE id = ?')
    .bind(id)
    .first<{ id: number; assigned_to: number | null }>();

  if (!existingTask) {
    return c.json({ success: false, error: 'Task not found' }, 404);
  }

  if (currentUser.role !== 'admin' && existingTask.assigned_to !== currentUser.id) {
    return c.json({ success: false, error: 'Forbidden: You can only delete your own tasks' }, 403);
  }

  await c.env.DB.prepare('DELETE FROM tasks WHERE id = ?').bind(id).run();

  return c.json({
    success: true,
    message: 'Task deleted successfully',
  }, 200);
});

export default taskRoutes;
