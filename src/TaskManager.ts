
import {
  Task,
  TaskStatus,
  TaskPriority,
  CreateTaskInput,
  UpdateTaskInput,
  OperationResult,
  TaskFilter,
} from './models';

import { findById, filterItems, generateId } from './utils';


export class TaskManager {
  private tasks: Task[] = [];


  getAllTasks(): ReadonlyArray<Task> {
    return [...this.tasks];
  }


  getTaskCount(): number {
    return this.tasks.length;
  }


  addTask(input: CreateTaskInput): OperationResult<Task> {
    const newTask: Task = {
      id: generateId(),
      title: input.title,
      description: input.description,
      status: input.status,
      priority: input.priority,
      createdAt: new Date(),
    };

    this.tasks.push(newTask);

    return {
      success: true,
      data: newTask,
      message: `Задачу "${newTask.title}" успішно додано`,
    };
  }


  updateTask(input: UpdateTaskInput): OperationResult<Task> {
    const taskIndex: number = this.tasks.findIndex(
      (task: Task): boolean => task.id === input.id
    );

    if (taskIndex === -1) {
      return {
        success: false,
        error: `Задачу з id "${input.id}" не знайдено. Оновлення неможливе.`,
      };
    }

    const existingTask: Task = this.tasks[taskIndex];
    const updatedTask: Task = {
      ...existingTask,
      ...input,

      completedAt:
        input.status === TaskStatus.Done
          ? new Date()
          : input.status !== undefined
            ? undefined
            : existingTask.completedAt,
    };

    this.tasks[taskIndex] = updatedTask;

    return {
      success: true,
      data: updatedTask,
      message: `Задачу "${updatedTask.title}" успішно оновлено`,
    };
  }


  deleteTask(id: string): OperationResult<Task> {
    const task: Task | undefined = findById<Task>(this.tasks, id);

    if (!task) {
      return {
        success: false,
        error: `Задачу з id "${id}" не знайдено. Видалення неможливе.`,
      };
    }

    this.tasks = this.tasks.filter((t: Task): boolean => t.id !== id);

    return {
      success: true,
      data: task,
      message: `Задачу "${task.title}" успішно видалено`,
    };
  }


  getTasksByStatus(status: TaskStatus): Task[] {
    return filterItems<Task>(
      this.tasks,
      (task: Task): boolean => task.status === status
    );
  }


  getTasksByPriority(priority: TaskPriority): Task[] {
    return filterItems<Task>(
      this.tasks,
      (task: Task): boolean => task.priority === priority
    );
  }


  getTaskById(id: string): Task | undefined {
    return findById<Task>(this.tasks, id);
  }


  filterTasks(filter: TaskFilter): Task[] {
    return filterItems<Task>(this.tasks, (task: Task): boolean => {
      if (filter.status !== undefined && task.status !== filter.status) {
        return false;
      }
      if (filter.priority !== undefined && task.priority !== filter.priority) {
        return false;
      }
      if (filter.searchQuery) {
        const query: string = filter.searchQuery.toLowerCase();
        return (
          task.title.toLowerCase().includes(query) ||
          task.description.toLowerCase().includes(query)
        );
      }
      return true;
    });
  }


  getStatistics(): Record<string, number> {
    const stats: Record<string, number> = {
      total: this.tasks.length,
      todo: this.getTasksByStatus(TaskStatus.Todo).length,
      inProgress: this.getTasksByStatus(TaskStatus.InProgress).length,
      done: this.getTasksByStatus(TaskStatus.Done).length,
      cancelled: this.getTasksByStatus(TaskStatus.Cancelled).length,
      low: this.getTasksByPriority(TaskPriority.Low).length,
      medium: this.getTasksByPriority(TaskPriority.Medium).length,
      high: this.getTasksByPriority(TaskPriority.High).length,
      critical: this.getTasksByPriority(TaskPriority.Critical).length,
    };
    return stats;
  }
}
