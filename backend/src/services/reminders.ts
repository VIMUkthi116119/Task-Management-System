interface DueTaskRow {
  id: number;
  title: string;
  due_date: string;
  assigned_to: number;
}

export interface ReminderRunResult {
  checkedAt: string;
  remindersCreated: number;
  taskIds: number[];
}

/**
 * Checks for incomplete tasks due today, tomorrow, or overdue that have an assignee
 * and haven't triggered a reminder yet (`reminder_sent = 0`).
 * Inserts a notification per matching task and marks `reminder_sent = 1`.
 */
export async function runScheduledReminders(db: D1Database): Promise<ReminderRunResult> {
  const { results } = await db
    .prepare(
      `SELECT id, title, due_date, assigned_to
       FROM tasks
       WHERE status != 'done'
         AND reminder_sent = 0
         AND assigned_to IS NOT NULL
         AND due_date IS NOT NULL
         AND date(due_date) <= date('now', '+1 day')`
    )
    .all<DueTaskRow>();

  const dueTasks = results || [];
  const taskIds: number[] = [];

  const todayStr = new Date().toISOString().slice(0, 10);

  for (const task of dueTasks) {
    const dueStr = task.due_date.slice(0, 10);
    let timingText = `due on ${dueStr}`;
    if (dueStr < todayStr) {
      timingText = `overdue (was due ${dueStr})`;
    } else if (dueStr === todayStr) {
      timingText = `due today (${dueStr})`;
    } else {
      timingText = `due tomorrow (${dueStr})`;
    }

    const message = `Reminder: Task "${task.title}" is ${timingText}!`;

    await db
      .prepare(
        `INSERT INTO notifications (user_id, task_id, message, is_read, created_at)
         VALUES (?, ?, ?, 0, datetime('now'))`
      )
      .bind(task.assigned_to, task.id, message)
      .run();

    await db
      .prepare(`UPDATE tasks SET reminder_sent = 1 WHERE id = ?`)
      .bind(task.id)
      .run();

    taskIds.push(task.id);
  }

  return {
    checkedAt: new Date().toISOString(),
    remindersCreated: taskIds.length,
    taskIds,
  };
}
