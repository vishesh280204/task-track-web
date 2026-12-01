import {
  AlertCircle,
  Calendar,
  Clock,
  FolderKanban,
  Lock,
  Users,
} from 'lucide-react';
import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  TaskPriorityBadge,
  TaskStatusBadge,
} from '@/components/tasks/TaskBadges';
import { TaskStatusActions } from '@/components/tasks/TaskStatusActions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDisplayDate, isTaskOverdue } from '@/lib/taskUtils';
import { TaskDTO } from '@/types/task.types';

interface TaskSummaryCardProps {
  task: TaskDTO;
  showAssignees?: boolean;
  showUpdatedAt?: boolean;
  leadingSlot?: ReactNode;
}

/**
 * Reusable task list card with project key link, status/priority/overdue badges,
 * metadata summary, optional selection slot (for Module 07 bulk actions), and
 * inline status transition buttons.
 */
export function TaskSummaryCard({
  task,
  showAssignees = false,
  showUpdatedAt = false,
  leadingSlot,
}: TaskSummaryCardProps) {
  const overdue = isTaskOverdue(task);
  const unfinishedBlockers = task.blockedBy.filter(
    (blocker) => blocker.status !== 'Done'
  ).length;
  const assigneeNames = task.assignees.map((user) => user.name).join(', ');

  return (
    <li className="rounded-xl border bg-card p-4 shadow-xs transition-shadow hover:shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          {leadingSlot ? <div className="pt-1 shrink-0">{leadingSlot}</div> : null}

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {task.project ? (
                <Link
                  to={`/projects/${task.project.id}`}
                  className="inline-flex items-center gap-1 rounded-md border bg-secondary px-2 py-0.5 font-mono text-xs font-semibold text-slate-800 hover:bg-accent"
                >
                  <FolderKanban className="h-3 w-3" />
                  <span>{task.project.key}</span>
                </Link>
              ) : null}
              {task.project?.archived ? (
                <Badge variant="warning">Archived Project</Badge>
              ) : null}
              <TaskStatusBadge status={task.status} />
              <TaskPriorityBadge priority={task.priority} />
              {overdue ? (
                <Badge variant="danger" className="gap-1">
                  <AlertCircle className="h-3 w-3" />
                  <span>Overdue</span>
                </Badge>
              ) : null}
            </div>

            <Link
              to={`/tasks/${task.id}`}
              className="block text-base font-semibold text-slate-900 hover:text-primary hover:underline"
            >
              {task.title}
            </Link>

            {task.description ? (
              <p className="line-clamp-2 text-sm text-muted-foreground">
                {task.description}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                <span>{formatDisplayDate(task.dueDate)}</span>
              </span>

              {showAssignees ? (
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  <span>
                    {assigneeNames ? assigneeNames : 'Unassigned'}
                  </span>
                </span>
              ) : null}

              {task.blockedBy.length > 0 ? (
                <span className="inline-flex items-center gap-1">
                  <Lock className="h-3.5 w-3.5" />
                  <span>
                    Blocked by {task.blockedBy.length}
                    {unfinishedBlockers > 0
                      ? ` (${unfinishedBlockers} open)`
                      : ' (all done)'}
                  </span>
                </span>
              ) : null}

              {showUpdatedAt ? (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Updated {formatDisplayDate(task.updatedAt)}</span>
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="shrink-0">
          <Link to={`/tasks/${task.id}`}>
            <Button variant="outline" size="sm">
              Open Detail
            </Button>
          </Link>
        </div>
      </div>

      {task.allowedTransitions.length > 0 ? (
        <div className="mt-3 border-t pt-3">
          <TaskStatusActions task={task} compact />
        </div>
      ) : null}
    </li>
  );
}
