import {
  ApiResponse,
  AuthResponse,
  CreateTaskDTO,
  CreateUserDTO,
  NotificationsResponse,
  ReminderRunResult,
  Task,
  UpdateTaskDTO,
  User,
  UserWithStats,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8787';
export const TOKEN_STORAGE_KEY = 'taskflow_jwt_token';

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function handleResponse<T>(res: Response, fallbackMsg: string): Promise<T> {
  if (res.status === 401) {
    // Only clear token if not hitting login itself
    if (!res.url.endsWith('/api/auth/login')) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }
  const body: ApiResponse<T> = await res.json().catch(() => ({
    success: false,
    error: fallbackMsg,
  }));

  if (!res.ok || !body.success) {
    throw new Error(body.error || fallbackMsg);
  }
  return body.data as T;
}

export const authApi = {
  async login(email: string, password: string): Promise<AuthResponse> {
    const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    return handleResponse<AuthResponse>(res, 'Login failed');
  },

  async me(): Promise<User> {
    const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
      headers: getAuthHeaders(),
    });
    return handleResponse<User>(res, 'Failed to fetch current user');
  },
};

export const adminApi = {
  async getUsers(): Promise<UserWithStats[]> {
    const res = await fetch(`${API_BASE_URL}/api/admin/users`, {
      headers: getAuthHeaders(),
    });
    return handleResponse<UserWithStats[]>(res, 'Failed to load team users');
  },

  async createUser(dto: CreateUserDTO): Promise<User> {
    const res = await fetch(`${API_BASE_URL}/api/admin/users`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(dto),
    });
    return handleResponse<User>(res, 'Failed to create user');
  },

  async toggleUserStatus(id: number, isActive: boolean): Promise<User> {
    const res = await fetch(`${API_BASE_URL}/api/admin/users/${id}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ is_active: isActive }),
    });
    return handleResponse<User>(res, 'Failed to update user status');
  },

  async triggerReminders(): Promise<ReminderRunResult> {
    const res = await fetch(`${API_BASE_URL}/api/admin/trigger-reminders`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    return handleResponse<ReminderRunResult>(res, 'Failed to run reminder check');
  },
};

export const taskApi = {
  async getTasks(search?: string, priority?: string, assignedTo?: string): Promise<Task[]> {
    const params = new URLSearchParams();
    if (search && search.trim()) params.append('search', search.trim());
    if (priority && priority !== 'all') params.append('priority', priority);
    if (assignedTo && assignedTo !== 'all') params.append('assigned_to', assignedTo);

    const url = `${API_BASE_URL}/api/tasks${params.toString() ? `?${params.toString()}` : ''}`;
    const res = await fetch(url, {
      headers: getAuthHeaders(),
    });
    return handleResponse<Task[]>(res, 'Failed to fetch tasks');
  },

  async createTask(dto: CreateTaskDTO): Promise<Task> {
    const res = await fetch(`${API_BASE_URL}/api/tasks`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(dto),
    });
    return handleResponse<Task>(res, 'Failed to create task');
  },

  async updateTask(id: number, dto: UpdateTaskDTO): Promise<Task> {
    const res = await fetch(`${API_BASE_URL}/api/tasks/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(dto),
    });
    return handleResponse<Task>(res, 'Failed to update task');
  },

  async deleteTask(id: number): Promise<void> {
    const res = await fetch(`${API_BASE_URL}/api/tasks/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    await handleResponse<unknown>(res, 'Failed to delete task');
  },
};

export const notificationApi = {
  async getNotifications(): Promise<NotificationsResponse> {
    const res = await fetch(`${API_BASE_URL}/api/notifications`, {
      headers: getAuthHeaders(),
    });
    return handleResponse<NotificationsResponse>(res, 'Failed to load notifications');
  },

  async markAsRead(id: number): Promise<void> {
    const res = await fetch(`${API_BASE_URL}/api/notifications/${id}/read`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
    });
    await handleResponse<unknown>(res, 'Failed to mark notification as read');
  },

  async markAllAsRead(): Promise<void> {
    const res = await fetch(`${API_BASE_URL}/api/notifications/read-all`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
    });
    await handleResponse<unknown>(res, 'Failed to mark all notifications as read');
  },
};
