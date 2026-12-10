import { Hono } from 'hono';
import { sign } from 'hono/jwt';
import { AppVariables, Env, LoginDTO, PublicUser, User } from '../types';
import { hashPassword, verifyPassword } from '../utils/crypto';
import { authMiddleware } from '../middleware/auth';

const authRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

/**
 * Seeds default Admin and Member accounts if the users table is completely empty.
 * Also assigns any legacy unassigned tasks to the default member so dashboards look populated.
 */
async function ensureInitialSeed(db: D1Database): Promise<void> {
  const countRow = await db.prepare('SELECT COUNT(*) as count FROM users').first<{ count: number }>();
  if (countRow && countRow.count > 0) return;

  const adminHash = await hashPassword('Admin@123');
  const memberHash = await hashPassword('Member@123');

  await db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role, is_active, created_at)
       VALUES (?, ?, ?, 'admin', 1, datetime('now'))`
    )
    .bind('Senior Admin', 'admin@taskflow.dev', adminHash)
    .run();

  const memberResult = await db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role, is_active, created_at)
       VALUES (?, ?, ?, 'member', 1, datetime('now'))
       RETURNING id`
    )
    .bind('Vimukthi (Member)', 'member@taskflow.dev', memberHash)
    .first<{ id: number }>();

  if (memberResult) {
    await db
      .prepare('UPDATE tasks SET assigned_to = ? WHERE assigned_to IS NULL')
      .bind(memberResult.id)
      .run();
  }
}

// POST /api/auth/login
authRoutes.post('/login', async (c) => {
  let body: LoginDTO;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ success: false, error: 'Invalid JSON payload' }, 400);
  }

  const email = body.email?.trim().toLowerCase();
  const password = body.password;

  if (!email || !password) {
    return c.json({ success: false, error: 'Email and password are required' }, 400);
  }

  await ensureInitialSeed(c.env.DB);

  const user = await c.env.DB.prepare('SELECT * FROM users WHERE LOWER(email) = ?')
    .bind(email)
    .first<User>();

  if (!user) {
    return c.json({ success: false, error: 'Invalid email or password' }, 401);
  }

  if (user.is_active !== 1) {
    return c.json({ success: false, error: 'Your account has been deactivated by an administrator' }, 403);
  }

  const isValid = await verifyPassword(password, user.password_hash);
  if (!isValid) {
    return c.json({ success: false, error: 'Invalid email or password' }, 401);
  }

  const secret = c.env.JWT_SECRET || 'taskflow-edge-jwt-secret-change-in-prod-2026';
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7; // 7 days

  const token = await sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      exp,
    },
    secret,
    'HS256'
  );

  const publicUser: PublicUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    is_active: user.is_active,
    created_at: user.created_at,
  };

  return c.json({
    success: true,
    data: {
      token,
      user: publicUser,
    },
  }, 200);
});

// GET /api/auth/me
authRoutes.get('/me', authMiddleware, (c) => {
  const user = c.get('user');
  return c.json({
    success: true,
    data: user,
  }, 200);
});

export default authRoutes;
