import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getApiErrorMessage } from '@/api/client';
import { fetchMyTasks } from '@/api/tasks';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import { TaskSummaryCard } from '@/components/tasks/TaskSummaryCard';
import { Button } from '@/components/ui/button';
import { TASK_STATUSES, TASK_STATUS_LABELS } from '@/lib/taskUtils';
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
          {filteredTasks.map((task) => (
            <TaskSummaryCard key={task.id} task={task} />
          ))}
        </ul>
      )}
    </div>
  );
}
