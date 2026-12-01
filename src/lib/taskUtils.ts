import { TaskDTO, TaskPriority, TaskStatus } from '@/types/task.types';

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  Backlog: 'Backlog',
  InProgress: 'In Progress',
  InReview: 'In Review',
  Done: 'Done',
  Blocked: 'Blocked',
};

export const TASK_PRIORITIES: TaskPriority[] = [
  'Low',
  'Medium',
  'High',
  'Critical',
];

export const TASK_STATUSES: TaskStatus[] = [
  'Backlog',
  'InProgress',
  'InReview',
  'Done',
  'Blocked',
];

export function formatTransitionActionLabel(
  targetStatus: TaskStatus,
  currentStatus?: TaskStatus
): string {
  if (currentStatus === 'Blocked') {
    return `Unblock to ${TASK_STATUS_LABELS[targetStatus]}`;
  }
  if (currentStatus === 'Done' && targetStatus === 'Backlog') {
    return 'Reopen to Backlog';
  }
  if (targetStatus === 'Blocked') {
    return 'Mark Blocked';
  }
  return `Move to ${TASK_STATUS_LABELS[targetStatus]}`;
}

export function formatDateInputValue(isoDate: string | null): string {
  if (!isoDate) {
    return '';
  }
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  return parsed.toISOString().slice(0, 10);
}

export function dateInputToIso(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  return new Date(`${trimmed}T12:00:00.000Z`).toISOString();
}

export function formatDisplayDate(isoDate: string | null): string {
  if (!isoDate) {
    return 'No due date';
  }
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return 'Invalid date';
  }
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function isTaskOverdue(
  task: Pick<TaskDTO, 'dueDate' | 'status'>
): boolean {
  if (!task.dueDate || task.status === 'Done') {
    return false;
  }
  return new Date(task.dueDate).getTime() < Date.now();
}
