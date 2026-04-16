import './style.css';
import { TaskManager } from './TaskManager';
import {
  Task,
  TaskStatus,
  TaskPriority,
  CreateTaskInput,
  UpdateTaskInput,
  OperationResult,
  statusLabels,
  priorityLabels,
  statusColors,
  priorityColors,
} from './models';
import { isTask, formatDate } from './utils';

const manager = new TaskManager();
let activeFilter: { status?: TaskStatus; priority?: TaskPriority; search?: string } = {};

type ToastType = 'success' | 'error' | 'info';

function showToast(message: string, type: ToastType): void {
  let container: HTMLElement | null = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast: HTMLDivElement = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout((): void => {
    toast.classList.add('toast-exit');
    setTimeout((): void => toast.remove(), 250);
  }, 3000);
}

interface LogEntry {
  time: string;
  icon: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

const logs: LogEntry[] = [];

function addLog(message: string, type: LogEntry['type'], icon: string): void {
  const now: Date = new Date();
  const time: string = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
  logs.unshift({ time, icon, message, type });
  if (logs.length > 50) logs.pop();
  renderLogs();
}

function renderLogs(): void {
  const logList: HTMLElement | null = document.getElementById('log-list');
  if (!logList) return;

  logList.innerHTML = logs
    .map(
      (log: LogEntry): string => `
    <div class="log-entry log-${log.type}">
      <span class="log-time">${log.time}</span>
      <span class="log-icon">${log.icon}</span>
      <span class="log-msg">${log.message}</span>
    </div>
  `
    )
    .join('');
}


function renderStats(): void {
  const stats: Record<string, number> = manager.getStatistics();
  const container: HTMLElement | null = document.getElementById('stats-bar');
  if (!container) return;

  const items: Array<{ label: string; value: number; color: string }> = [
    { label: 'Усього', value: stats['total'], color: 'var(--accent-primary)' },
    { label: 'До виконання', value: stats['todo'], color: 'var(--status-todo)' },
    { label: 'В процесі', value: stats['inProgress'], color: 'var(--status-progress)' },
    { label: 'Виконано', value: stats['done'], color: 'var(--status-done)' },
    { label: 'Скасовано', value: stats['cancelled'], color: 'var(--status-cancelled)' },
  ];

  container.innerHTML = items
    .map(
      (item): string => `
    <div class="stat-card">
      <div class="stat-value" style="color: ${item.color}">${item.value}</div>
      <div class="stat-label">${item.label}</div>
    </div>
  `
    )
    .join('');
}

function renderTasks(): void {
  const container: HTMLElement | null = document.getElementById('task-grid');
  if (!container) return;

  let tasks: ReadonlyArray<Task> = manager.getAllTasks();

  if (activeFilter.status || activeFilter.priority || activeFilter.search) {
    tasks = manager.filterTasks({
      status: activeFilter.status,
      priority: activeFilter.priority,
      searchQuery: activeFilter.search,
    });
  }

  if (tasks.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1">
        <div class="empty-icon">📭</div>
        <p>Задач не знайдено</p>
      </div>
    `;
    return;
  }

  container.innerHTML = tasks
    .map(
      (task: Task): string => `
    <div class="task-card" data-priority="${task.priority}" data-id="${task.id}">
      <div class="task-card-header">
        <div class="task-card-title">${escapeHtml(task.title)}</div>
        <div class="task-card-actions">
          <button class="btn-edit" onclick="window.openEditModal('${task.id}')" title="Редагувати">✏️</button>
          <button class="btn-delete" onclick="window.handleDelete('${task.id}')" title="Видалити">🗑️</button>
        </div>
      </div>
      <div class="task-card-desc">${escapeHtml(task.description)}</div>
      <div class="task-card-meta">
        <span class="badge badge-status" style="color: ${statusColors[task.status]}; border: 1px solid ${statusColors[task.status]}33">
          ${statusLabels[task.status]}
        </span>
        <span class="badge badge-priority" style="color: ${priorityColors[task.priority]}; border: 1px solid ${priorityColors[task.priority]}33">
          ${priorityLabels[task.priority]}
        </span>
        <span class="task-card-date">${formatDate(task.createdAt)}</span>
      </div>
      ${task.completedAt ? `<div class="task-card-date" style="margin-top:8px">✅ Завершено: ${formatDate(task.completedAt)}</div>` : ''}
    </div>
  `
    )
    .join('');
}

function escapeHtml(str: string): string {
  const div: HTMLDivElement = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function renderAll(): void {
  renderStats();
  renderTasks();
}


function openCreateModal(): void {
  const overlay: HTMLDivElement = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'modal-overlay';
  overlay.onclick = (e: MouseEvent): void => {
    if (e.target === overlay) overlay.remove();
  };

  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h2>➕ Нова задача</h2>
        <button class="modal-close" onclick="document.getElementById('modal-overlay')?.remove()">✕</button>
      </div>
      <div class="modal-body">
        <div class="form-group">
          <label for="task-title">Назва</label>
          <input type="text" id="task-title" placeholder="Введіть назву задачі..." />
        </div>
        <div class="form-group">
          <label for="task-desc">Опис</label>
          <textarea id="task-desc" placeholder="Введіть опис задачі..."></textarea>
        </div>
        <div class="form-group">
          <label for="task-status">Статус</label>
          <select id="task-status">
            ${Object.values(TaskStatus)
      .map((s: TaskStatus): string => `<option value="${s}">${statusLabels[s]}</option>`)
      .join('')}
          </select>
        </div>
        <div class="form-group">
          <label for="task-priority">Пріоритет</label>
          <select id="task-priority">
            ${Object.values(TaskPriority)
      .map((p: TaskPriority): string => `<option value="${p}">${priorityLabels[p]}</option>`)
      .join('')}
          </select>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" onclick="document.getElementById('modal-overlay')?.remove()">Скасувати</button>
        <button class="btn btn-primary" id="btn-save-task">Створити</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  document.getElementById('btn-save-task')?.addEventListener('click', (): void => {
    const title: string = (document.getElementById('task-title') as HTMLInputElement).value.trim();
    const description: string = (document.getElementById('task-desc') as HTMLTextAreaElement).value.trim();
    const status: TaskStatus = (document.getElementById('task-status') as HTMLSelectElement).value as TaskStatus;
    const priority: TaskPriority = (document.getElementById('task-priority') as HTMLSelectElement).value as TaskPriority;

    if (!title) {
      showToast('Назва задачі є обов\'язковою', 'error');
      return;
    }

    const input: CreateTaskInput = { title, description, status, priority };
    const result: OperationResult<Task> = manager.addTask(input);

    if (result.success) {
      showToast(result.message, 'success');
      addLog(`Додано: "${title}"`, 'success', '➕');
      overlay.remove();
      renderAll();
    }
  });
}

function openEditModal(taskId: string): void {
  const task: Task | undefined = manager.getTaskById(taskId);
  if (!task) {
    showToast('Задачу не знайдено', 'error');
    return;
  }

  const overlay: HTMLDivElement = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'modal-overlay';
  overlay.onclick = (e: MouseEvent): void => {
    if (e.target === overlay) overlay.remove();
  };

  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h2>✏️ Редагувати задачу</h2>
        <button class="modal-close" onclick="document.getElementById('modal-overlay')?.remove()">✕</button>
      </div>
      <div class="modal-body">
        <div class="form-group">
          <label for="edit-title">Назва</label>
          <input type="text" id="edit-title" value="${escapeHtml(task.title)}" />
        </div>
        <div class="form-group">
          <label for="edit-desc">Опис</label>
          <textarea id="edit-desc">${escapeHtml(task.description)}</textarea>
        </div>
        <div class="form-group">
          <label for="edit-status">Статус</label>
          <select id="edit-status">
            ${Object.values(TaskStatus)
      .map((s: TaskStatus): string => `<option value="${s}" ${s === task.status ? 'selected' : ''}>${statusLabels[s]}</option>`)
      .join('')}
          </select>
        </div>
        <div class="form-group">
          <label for="edit-priority">Пріоритет</label>
          <select id="edit-priority">
            ${Object.values(TaskPriority)
      .map((p: TaskPriority): string => `<option value="${p}" ${p === task.priority ? 'selected' : ''}>${priorityLabels[p]}</option>`)
      .join('')}
          </select>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" onclick="document.getElementById('modal-overlay')?.remove()">Скасувати</button>
        <button class="btn btn-primary" id="btn-update-task">Оновити</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  document.getElementById('btn-update-task')?.addEventListener('click', (): void => {
    const title: string = (document.getElementById('edit-title') as HTMLInputElement).value.trim();
    const description: string = (document.getElementById('edit-desc') as HTMLTextAreaElement).value.trim();
    const status: TaskStatus = (document.getElementById('edit-status') as HTMLSelectElement).value as TaskStatus;
    const priority: TaskPriority = (document.getElementById('edit-priority') as HTMLSelectElement).value as TaskPriority;

    if (!title) {
      showToast('Назва задачі є обов\'язковою', 'error');
      return;
    }

    const input: UpdateTaskInput = { id: taskId, title, description, status, priority };
    const result: OperationResult<Task> = manager.updateTask(input);

    if (result.success) {
      showToast(result.message, 'success');
      addLog(`Оновлено: "${title}"`, 'success', '✏️');
      overlay.remove();
      renderAll();
    } else {
      showToast(result.error, 'error');
      addLog(`Помилка оновлення: ${result.error}`, 'error', '⚠️');
    }
  });
}

function handleDelete(taskId: string): void {
  const task: Task | undefined = manager.getTaskById(taskId);
  if (!task) return;

  const result: OperationResult<Task> = manager.deleteTask(taskId);
  if (result.success) {
    showToast(result.message, 'success');
    addLog(`Видалено: "${task.title}"`, 'info', '🗑️');
    renderAll();
  } else {
    showToast(result.error, 'error');
    addLog(`Помилка видалення: ${result.error}`, 'error', '⚠️');
  }
}

declare global {
  interface Window {
    openEditModal: (id: string) => void;
    handleDelete: (id: string) => void;
  }
}
window.openEditModal = openEditModal;
window.handleDelete = handleDelete;

function seedTasks(): void {
  const seedData: CreateTaskInput[] = [
    {
      title: 'Налаштувати TypeScript проект',
      description: 'Ініціалізувати проект з Vite, налаштувати tsconfig.json зі strict mode',
      status: TaskStatus.Done,
      priority: TaskPriority.High,
    },
    {
      title: 'Створити модель даних Task',
      description: 'Реалізувати інтерфейс Task, enum для статусу та пріоритету, utility types',
      status: TaskStatus.Done,
      priority: TaskPriority.Critical,
    },
    {
      title: 'Реалізувати TaskManager клас',
      description: 'CRUD операції: додавання, оновлення, видалення, пошук задач',
      status: TaskStatus.InProgress,
      priority: TaskPriority.Critical,
    },
    {
      title: 'Додати generic-функцію пошуку',
      description: 'Створити findById<T extends HasId> для типобезпечного пошуку в масиві',
      status: TaskStatus.InProgress,
      priority: TaskPriority.High,
    },
    {
      title: 'Реалізувати type guard isTask',
      description: 'Type guard функція для перевірки чи об\'єкт є валідною задачею Task',
      status: TaskStatus.Todo,
      priority: TaskPriority.Medium,
    },
    {
      title: 'Написати CSS стилі',
      description: 'Створити premium dark theme з анімаціями, glassmorphism ефектами',
      status: TaskStatus.Todo,
      priority: TaskPriority.Medium,
    },
    {
      title: 'Додати фільтрацію задач',
      description: 'Фільтрація за статусом, пріоритетом та текстовий пошук',
      status: TaskStatus.Todo,
      priority: TaskPriority.Low,
    },
    {
      title: 'Перевірити заборону any',
      description: 'Переконатися що в коді немає жодного використання типу any',
      status: TaskStatus.Todo,
      priority: TaskPriority.High,
    },
    {
      title: 'Зробити скріншоти для здачі',
      description: 'Скріншоти: список задач, додавання, оновлення, фільтрація',
      status: TaskStatus.Todo,
      priority: TaskPriority.Low,
    },
    {
      title: 'Завантажити на GitHub',
      description: 'Створити окремий репозиторій та завантажити фінальну версію',
      status: TaskStatus.Cancelled,
      priority: TaskPriority.Medium,
    },
  ];

  seedData.forEach((input: CreateTaskInput): void => {
    manager.addTask(input);
  });

  addLog('Завантажено 10 тестових задач', 'info', '📦');
}

function renderTypeGuardDemo(): void {
  const container: HTMLElement | null = document.getElementById('type-guard-demo');
  if (!container) return;

  const testObjects: Array<{ label: string; obj: unknown }> = [
    {
      label: 'Валідна задача (з менеджера)',
      obj: manager.getAllTasks()[0],
    },
    {
      label: 'Рядок',
      obj: 'це просто рядок',
    },
    {
      label: 'Число',
      obj: 42,
    },
    {
      label: 'Об\'єкт без потрібних полів',
      obj: { name: 'test', value: 123 },
    },
    {
      label: 'null',
      obj: null,
    },
    {
      label: 'Об\'єкт, схожий на Task, але без status',
      obj: {
        id: 'fake-1',
        title: 'Fake task',
        description: 'Missing status',
        priority: 'high',
        createdAt: new Date(),
      },
    },
  ];

  container.innerHTML = testObjects
    .map((item: { label: string; obj: unknown }): string => {
      const result: boolean = isTask(item.obj);
      const objStr: string = item.obj === null
        ? 'null'
        : typeof item.obj === 'object'
          ? JSON.stringify(item.obj, (key: string, value: unknown): unknown => {
            if (value instanceof Date) return value.toISOString();
            return value;
          }, 2).substring(0, 120) + (JSON.stringify(item.obj).length > 120 ? '...' : '')
          : String(item.obj);

      return `
        <div class="type-guard-card">
          <strong>${escapeHtml(item.label)}</strong>
          <code>${escapeHtml(objStr)}</code>
          <div class="result ${result ? 'result-true' : 'result-false'}">
            isTask() → ${result ? '✅ true (це Task)' : '❌ false (це не Task)'}
          </div>
        </div>
      `;
    })
    .join('');
}

function demoErrorHandling(): void {
  const updateResult: OperationResult<Task> = manager.updateTask({
    id: 'non-existent-id-123',
    title: 'Неіснуюча задача',
  });
  if (!updateResult.success) {
    addLog(`[Демо помилки] ${updateResult.error}`, 'error', '⚠️');
  }

  const deleteResult: OperationResult<Task> = manager.deleteTask('non-existent-id-456');
  if (!deleteResult.success) {
    addLog(`[Демо помилки] ${deleteResult.error}`, 'error', '⚠️');
  }
}

function initApp(): void {
  const app: HTMLElement | null = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    <header class="app-header">
      <h1>📋 Task Manager</h1>
      <p>Типобезпечний менеджер задач на TypeScript</p>
    </header>

    <div id="stats-bar" class="stats-bar"></div>

    <div class="toolbar">
      <input type="text" id="search-input" placeholder="🔍 Пошук задач..." />
      <select id="filter-status">
        <option value="">Усі статуси</option>
        ${Object.values(TaskStatus)
      .map((s: TaskStatus): string => `<option value="${s}">${statusLabels[s]}</option>`)
      .join('')}
      </select>
      <select id="filter-priority">
        <option value="">Усі пріоритети</option>
        ${Object.values(TaskPriority)
      .map((p: TaskPriority): string => `<option value="${p}">${priorityLabels[p]}</option>`)
      .join('')}
      </select>
      <button class="btn btn-primary" id="btn-add-task">➕ Нова задача</button>
    </div>

    <div class="log-panel">
      <div class="log-panel-header">
        <h3>📜 Журнал операцій</h3>
        <button class="btn btn-ghost btn-sm" id="btn-clear-logs">Очистити</button>
      </div>
      <div class="log-list" id="log-list"></div>
    </div>

    <div class="section-label">Задачі</div>
    <div class="task-grid" id="task-grid"></div>

    <div class="demo-section">
      <h3>🔍 Демонстрація Type Guard — isTask()</h3>
      <div class="type-guard-results" id="type-guard-demo"></div>
    </div>
  `;

  seedTasks();

  demoErrorHandling();

  renderAll();
  renderTypeGuardDemo();

  document.getElementById('btn-add-task')?.addEventListener('click', openCreateModal);

  document.getElementById('search-input')?.addEventListener('input', (e: Event): void => {
    const target = e.target as HTMLInputElement;
    activeFilter.search = target.value || undefined;
    renderTasks();
  });

  document.getElementById('filter-status')?.addEventListener('change', (e: Event): void => {
    const target = e.target as HTMLSelectElement;
    activeFilter.status = target.value ? (target.value as TaskStatus) : undefined;
    renderTasks();
  });

  document.getElementById('filter-priority')?.addEventListener('change', (e: Event): void => {
    const target = e.target as HTMLSelectElement;
    activeFilter.priority = target.value ? (target.value as TaskPriority) : undefined;
    renderTasks();
  });

  document.getElementById('btn-clear-logs')?.addEventListener('click', (): void => {
    logs.length = 0;
    renderLogs();
  });
}

document.addEventListener('DOMContentLoaded', initApp);
