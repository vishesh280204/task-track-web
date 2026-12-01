import { Badge, BadgeProps } from '@/components/ui/badge';
import { TASK_STATUS_LABELS } from '@/lib/taskUtils';
import { TaskPriority, TaskStatus } from '@/types/task.types';

const STATUS_VARIANTS: Record<TaskStatus, BadgeProps['variant']> = {
  Backlog: 'secondary',
  InProgress: 'info',
  InReview: 'default',
  Done: 'success',
  Blocked: 'danger',
};

const PRIORITY_VARIANTS: Record<TaskPriority, BadgeProps['variant']> = {
  Low: 'secondary',
  Medium: 'info',
  High: 'warning',
  Critical: 'danger',
};

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return (
    <Badge variant={STATUS_VARIANTS[status]}>
      {TASK_STATUS_LABELS[status]}
    </Badge>
  );
}

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  return <Badge variant={PRIORITY_VARIANTS[priority]}>{priority}</Badge>;
}
