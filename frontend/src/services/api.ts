import { ApiResponse, CreateTaskDTO, Task, UpdateTaskDTO } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8787';

export const taskApi = {
  // Fetch all tasks with optional search & priority
  async getTasks(search?: string, priority?: string): Promise<Task[]> {
    const params = new URLSearchParams();
    if (search && search.trim()) params.append('search', search.trim());
    if (priority && priority !== 'all') params.append('priority', priority);

    const url = `${API_BASE_URL}/api/tasks${params.toString() ? `?${params.toString()}` : ''}`;
    const res = await fetch(url);
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Failed to fetch tasks' }));
      throw new Error(err.error || 'Failed to fetch tasks');
    }
    const data: ApiResponse<Task[]> = await res.json();
    return data.data || [];
  },

  // Create a new task
  async createTask(dto: CreateTaskDTO): Promise<Task> {
    const res = await fetch(`${API_BASE_URL}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Failed to create task' }));
      throw new Error(err.error || 'Failed to create task');
    }
    const data: ApiResponse<Task> = await res.json();
    return data.data!;
  },

  // Update existing task
  async updateTask(id: number, dto: UpdateTaskDTO): Promise<Task> {
    const res = await fetch(`${API_BASE_URL}/api/tasks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Failed to update task' }));
      throw new Error(err.error || 'Failed to update task');
    }
    const data: ApiResponse<Task> = await res.json();
    return data.data!;
  },

  // Delete task
  async deleteTask(id: number): Promise<void> {
    const res = await fetch(`${API_BASE_URL}/api/tasks/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Failed to delete task' }));
      throw new Error(err.error || 'Failed to delete task');
    }
  }
};
