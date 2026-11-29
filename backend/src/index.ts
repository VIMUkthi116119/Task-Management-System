import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { Env, Task, CreateTaskDTO, UpdateTaskDTO, TaskStatus, TaskPriority } from './types';

const app = new Hono<{ Bindings: Env }>();

// 1. CORS Configuration
app.use('*', cors({
  origin: '*', // Allow all origins for dev / Cloudflare Pages frontend
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  exposeHeaders: ['Content-Length'],
  maxAge: 600,
}));

// 2. Global Error Handler
app.onError((err, c) => {
  console.error('Unhandled Server Error:', err);
  return c.json({
    success: false,
    error: err.message || 'Internal Server Error'
  }, 500);
});

// Health check endpoint
app.get('/', (c) => {
  return c.json({
    status: 'online',
    service: 'Task Management Edge API',
    runtime: 'Cloudflare Workers + D1'
  });
});

// 3. GET /api/tasks (With search & priority filters)
app.get('/api/tasks', async (c) => {
  const search = c.req.query('search')?.trim();
  const priority = c.req.query('priority')?.trim();

  let query = 'SELECT * FROM tasks WHERE 1=1';
  const params: any[] = [];

  if (search) {
    query += ' AND (title LIKE ? OR description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  if (priority && ['low', 'medium', 'high'].includes(priority)) {
    query += ' AND priority = ?';
    params.push(priority);
  }

  query += ' ORDER BY created_at DESC';

  const stmt = c.env.DB.prepare(query);
  const boundStmt = params.length > 0 ? stmt.bind(...params) : stmt;
  const { results } = await boundStmt.all<Task>();

  return c.json({
    success: true,
    data: results || []
  }, 200);
});

// 4. POST /api/tasks (Create a new task)
app.post('/api/tasks', async (c) => {
  let body: CreateTaskDTO;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ success: false, error: 'Invalid JSON payload' }, 400);
  }

  // Validate title
  if (!body.title || typeof body.title !== 'string' || body.title.trim().length === 0) {
    return c.json({ success: false, error: 'Title is required' }, 400);
  }

  const validStatuses: TaskStatus[] = ['todo', 'in_progress', 'done'];
  const validPriorities: TaskPriority[] = ['low', 'medium', 'high'];

  const title = body.title.trim();
  const description = body.description ? body.description.trim() : null;
  const status: TaskStatus = validStatuses.includes(body.status as TaskStatus) ? (body.status as TaskStatus) : 'todo';
  const priority: TaskPriority = validPriorities.includes(body.priority as TaskPriority) ? (body.priority as TaskPriority) : 'medium';
  const dueDate = body.due_date ? body.due_date.trim() : null;

  const result = await c.env.DB.prepare(
    `INSERT INTO tasks (title, description, status, priority, due_date, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))
     RETURNING *`
  )
  .bind(title, description, status, priority, dueDate)
  .first<Task>();

  return c.json({
    success: true,
    data: result
  }, 201);
});

// 5. PUT /api/tasks/:id (Update task)
app.put('/api/tasks/:id', async (c) => {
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

  // Check if task exists
  const existingTask = await c.env.DB.prepare('SELECT * FROM tasks WHERE id = ?').bind(id).first<Task>();
  if (!existingTask) {
    return c.json({ success: false, error: 'Task not found' }, 404);
  }

  const validStatuses: TaskStatus[] = ['todo', 'in_progress', 'done'];
  const validPriorities: TaskPriority[] = ['low', 'medium', 'high'];

  const title = body.title !== undefined ? body.title.trim() : existingTask.title;
  if (title.length === 0) {
    return c.json({ success: false, error: 'Title cannot be empty' }, 400);
  }

  const description = body.description !== undefined ? (body.description ? body.description.trim() : null) : existingTask.description;
  const status = body.status !== undefined && validStatuses.includes(body.status) ? body.status : existingTask.status;
  const priority = body.priority !== undefined && validPriorities.includes(body.priority) ? body.priority : existingTask.priority;
  const dueDate = body.due_date !== undefined ? (body.due_date ? body.due_date.trim() : null) : existingTask.due_date;

  const updatedTask = await c.env.DB.prepare(
    `UPDATE tasks
     SET title = ?, description = ?, status = ?, priority = ?, due_date = ?, updated_at = datetime('now')
     WHERE id = ?
     RETURNING *`
  )
  .bind(title, description, status, priority, dueDate, id)
  .first<Task>();

  return c.json({
    success: true,
    data: updatedTask
  }, 200);
});

// 6. DELETE /api/tasks/:id (Delete task)
app.delete('/api/tasks/:id', async (c) => {
  const id = parseInt(c.req.param('id'), 10);
  if (isNaN(id)) {
    return c.json({ success: false, error: 'Invalid task ID' }, 400);
  }

  const existingTask = await c.env.DB.prepare('SELECT id FROM tasks WHERE id = ?').bind(id).first();
  if (!existingTask) {
    return c.json({ success: false, error: 'Task not found' }, 404);
  }

  await c.env.DB.prepare('DELETE FROM tasks WHERE id = ?').bind(id).run();

  return c.json({
    success: true,
    message: 'Task deleted successfully'
  }, 200);
});

export default app;
