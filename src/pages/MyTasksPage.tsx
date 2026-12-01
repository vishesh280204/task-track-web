import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Calendar, FolderKanban, Lock } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getApiErrorMessage } from '@/api/client';
import { fetchMyTasks } from '@/api/tasks';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import {
  TaskPriorityBadge,
  TaskStatusBadge,
} from '@/components/tasks/TaskBadges';
import { TaskStatusActions } from '@/components/tasks/TaskStatusActions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  formatDisplayDate,
  isTaskOverdue,
} from '@/lib/taskUtils';
import { cn } from '@/lib/utils';
import { TaskStatus } from '@/types/task.types';

export function MyTasksPage() {
  const [includeArchived, setIncludeArchived] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'All' | TaskStatus>('All');

  const {
    data: tasks = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['my-tasks', includeArchived],
    queryFn: () => fetchMyTasks(includeArchived),
  });

  const filteredTasks = useMemo(() => {
    if (statusFilter === 'All') {
      return tasks;
    }
    return tasks.filter((task) => task.status === statusFilter);
  }, [statusFilter, tasks]);

  return (
    <div>
      <PageHeader
        title="My Assigned Tasks"
        description="Everything currently assigned to you across accessible client projects."
        actions={
          <Link to="/tasks">
            <Button variant="outline" size="sm">
              Browse All Tasks
            </Button>
          </Link>
        }
      />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Filter assigned tasks by status"
          className="flex flex-wrap gap-1.5"
        >
          {(['All', ...TASK_STATUSES] as const).map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={statusFilter === status}
              onClick={() => setStatusFilter(status)}
              className={cn(
                'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                statusFilter === status
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'bg-card text-slate-600 hover:text-slate-900'
              )}
            >
              {status === 'All' ? 'All' : TASK_STATUS_LABELS[status]}
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(e) => setIncludeArchived(e.target.checked)}
            className="h-4 w-4 rounded border-input text-primary"
          />
          <span>Include archived projects</span>
        </label>
      </div>

      {isLoading ? (
        <LoadingState label="Loading your assigned tasks..." />
      ) : isError ? (
        <ErrorState
          message={getApiErrorMessage(error, 'Failed to load assigned tasks.')}
          onRetry={() => void refetch()}
        />
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          title={
            statusFilter === 'All'
              ? 'No tasks assigned to you'
              : `No ${TASK_STATUS_LABELS[statusFilter]} tasks assigned to you`
          }
          description={
            statusFilter === 'All'
              ? 'Tasks assigned to your account across active projects will appear here.'
              : 'Switch status filters or check archived projects.'
          }
          action={
            <Link to="/projects">
              <Button variant="outline" size="sm">
                View Projects
              </Button>
            </Link>
          }
        />
      ) : (
        <ul className="space-y-3">
          {filteredTasks.map((task) => {
            const overdue = isTaskOverdue(task);
            const unfinishedBlockers = task.blockedBy.filter(
              (b) => b.status !== 'Done'
            ).length;

            return (
              <li
                key={task.id}
                className="rounded-xl border bg-card p-4 shadow-xs transition-shadow hover:shadow-sm"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1.5">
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
          })}
        </ul>
      )}
    </div>
  );
}
