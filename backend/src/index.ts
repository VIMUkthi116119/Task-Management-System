import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { AppVariables, Env } from './types';
import authRoutes from './routes/auth';
import adminRoutes from './routes/admin';
import taskRoutes from './routes/tasks';
import notificationRoutes from './routes/notifications';
import { runScheduledReminders } from './services/reminders';

const app = new Hono<{ Bindings: Env; Variables: AppVariables }>();

// 1. CORS Configuration
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  exposeHeaders: ['Content-Length'],
  maxAge: 600,
}));

// 2. Global Error Handler
app.onError((err, c) => {
  console.error('Unhandled Server Error:', err);
  return c.json({
    success: false,
    error: err.message || 'Internal Server Error',
  }, 500);
});

// Health check endpoint
app.get('/', (c) => {
  return c.json({
    status: 'online',
    service: 'Task Management Edge API',
    runtime: 'Cloudflare Workers + D1 + Cron Triggers',
    features: ['JWT Auth', 'Role-Based Access', 'Admin Panel', 'Scheduled Reminders'],
  });
});

// 3. API Routes
app.route('/api/auth', authRoutes);
app.route('/api/admin', adminRoutes);
app.route('/api/tasks', taskRoutes);
app.route('/api/notifications', notificationRoutes);

// 4. Export Worker with both HTTP fetch & Cloudflare Cron scheduled handlers
export default {
  fetch: app.fetch,
  async scheduled(
    _controller: ScheduledController,
    env: Env,
    ctx: ExecutionContext
  ): Promise<void> {
    ctx.waitUntil(
      runScheduledReminders(env.DB).then((res) => {
        console.log('Scheduled reminder run completed:', JSON.stringify(res));
      })
    );
  },
};
