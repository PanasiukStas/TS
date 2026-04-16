export enum TaskStatus {
  Todo = 'todo',
  InProgress = 'in-progress',
  Done = 'done',
  Cancelled = 'cancelled',
}


export enum TaskPriority {
  Low = 'low',
  Medium = 'medium',
  High = 'high',
  Critical = 'critical',
}

export interface Task {
  readonly id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  readonly createdAt: Date;
  completedAt?: Date;
}

export type CreateTaskInput = Omit<Task, 'id' | 'createdAt' | 'completedAt'>;


export type UpdateTaskInput = Pick<Task, 'id'> & Partial<Omit<Task, 'id' | 'createdAt'>>;


export type OperationResult<T> =
  | { success: true; data: T; message: string }
  | { success: false; error: string };

export type TaskFilter = {
  status?: TaskStatus;
  priority?: TaskPriority;
  searchQuery?: string;
};


export const statusLabels: Record<TaskStatus, string> = {
  [TaskStatus.Todo]: '📋 До виконання',
  [TaskStatus.InProgress]: '🔄 В процесі',
  [TaskStatus.Done]: '✅ Виконано',
  [TaskStatus.Cancelled]: '❌ Скасовано',
};

export const priorityLabels: Record<TaskPriority, string> = {
  [TaskPriority.Low]: '🟢 Низький',
  [TaskPriority.Medium]: '🟡 Середній',
  [TaskPriority.High]: '🟠 Високий',
  [TaskPriority.Critical]: '🔴 Критичний',
};

export const statusColors: Record<TaskStatus, string> = {
  [TaskStatus.Todo]: '#64748b',
  [TaskStatus.InProgress]: '#f59e0b',
  [TaskStatus.Done]: '#22c55e',
  [TaskStatus.Cancelled]: '#ef4444',
};

export const priorityColors: Record<TaskPriority, string> = {
  [TaskPriority.Low]: '#22c55e',
  [TaskPriority.Medium]: '#f59e0b',
  [TaskPriority.High]: '#f97316',
  [TaskPriority.Critical]: '#ef4444',
};
