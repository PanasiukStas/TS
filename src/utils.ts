import { Task, TaskStatus } from './models';


interface HasId {
  readonly id: string;
}

export function findById<T extends HasId>(items: T[], id: string): T | undefined {
  return items.find((item: T): boolean => item.id === id);
}


export function filterItems<T>(items: T[], predicate: (item: T) => boolean): T[] {
  return items.filter(predicate);
}


export function sortItems<T>(items: T[], compareFn: (a: T, b: T) => number): T[] {
  return [...items].sort(compareFn);
}


export function isTask(obj: unknown): obj is Task {
  if (typeof obj !== 'object' || obj === null) {
    return false;
  }

  const candidate = obj as Record<string, unknown>;

  return (
    typeof candidate['id'] === 'string' &&
    typeof candidate['title'] === 'string' &&
    typeof candidate['description'] === 'string' &&
    typeof candidate['status'] === 'string' &&
    Object.values(TaskStatus).includes(candidate['status'] as TaskStatus) &&
    typeof candidate['priority'] === 'string' &&
    candidate['createdAt'] instanceof Date
  );
}


export function generateId(): string {
  return `task-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}


export function formatDate(date: Date): string {
  return date.toLocaleDateString('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
