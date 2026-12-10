import { createMiddleware } from 'hono/factory';
import { verify } from 'hono/jwt';
import { AppVariables, Env, JWTPayload, PublicUser } from '../types';

export const authMiddleware = createMiddleware<{
  Bindings: Env;
  Variables: AppVariables;
}>(async (c, next) => {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ success: false, error: 'Unauthorized: Missing Bearer token' }, 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return c.json({ success: false, error: 'Unauthorized: Empty token' }, 401);
  }

  try {
    const secret = c.env.JWT_SECRET || 'taskflow-edge-jwt-secret-change-in-prod-2026';
    const payload = (await verify(token, secret, 'HS256')) as unknown as JWTPayload;

    const user = await c.env.DB.prepare(
      'SELECT id, name, email, role, is_active, created_at FROM users WHERE id = ?'
    )
      .bind(payload.sub)
      .first<PublicUser>();

    if (!user || user.is_active !== 1) {
      return c.json({ success: false, error: 'Unauthorized: Account inactive or not found' }, 401);
    }

    c.set('user', user);
    await next();
  } catch {
    return c.json({ success: false, error: 'Unauthorized: Invalid or expired token' }, 401);
  }
});

export const adminMiddleware = createMiddleware<{
  Bindings: Env;
  Variables: AppVariables;
}>(async (c, next) => {
  const user = c.get('user');
  if (!user || user.role !== 'admin') {
    return c.json({ success: false, error: 'Forbidden: Admin privileges required' }, 403);
  }
  await next();
});
