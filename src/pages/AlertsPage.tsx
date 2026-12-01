import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  BellOff,
  Calendar,
  FolderKanban,
  Info,
  RefreshCw,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { dismissAlert, fetchAlerts } from '@/api/alerts';
import { getApiErrorMessage } from '@/api/client';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import {
  TaskPriorityBadge,
  TaskStatusBadge,
} from '@/components/tasks/TaskBadges';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDisplayDate } from '@/lib/taskUtils';

export function AlertsPage() {
  const queryClient = useQueryClient();
  const [dismissingId, setDismissingId] = useState<string | null>(null);
  const [dismissError, setDismissError] = useState<string | null>(null);

  const alertsQuery = useQuery({
    queryKey: ['alerts', 'list'],
    queryFn: fetchAlerts,
  });

  const dismissMutation = useMutation({
    mutationFn: (alertId: string) => dismissAlert(alertId),
    onMutate: (alertId) => {
      setDismissingId(alertId);
      setDismissError(null);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['alerts'] });
    },
    onError: (err) => {
      setDismissError(
        getApiErrorMessage(err, 'Unable to dismiss alert right now.')
      );
    },
    onSettled: () => {
      setDismissingId(null);
    },
  });

  const alerts = alertsQuery.data?.alerts ?? [];
  const count = alertsQuery.data?.count ?? alerts.length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overdue Alerts"
        description="Active overdue reminders for tasks assigned to you across active projects."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={alertsQuery.isFetching}
              onClick={() => void alertsQuery.refetch()}
              className="gap-1.5"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  alertsQuery.isFetching ? 'animate-spin' : ''
                }`}
              />
              <span>Refresh</span>
            </Button>
            <Link to="/tasks?overdue=true">
              <Button variant="outline" size="sm">
                View Overdue Tasks
              </Button>
            </Link>
          </div>
        }
      />

      <div className="flex flex-col gap-2 rounded-xl border bg-card p-4 text-xs text-slate-600 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p>
            Alerts clear automatically when a task is completed or moved out of
            overdue status. Dismissed alerts automatically re-trigger if a
            task&apos;s due date is updated and remains overdue.
          </p>
        </div>
        <Badge variant={count > 0 ? 'danger' : 'secondary'} className="shrink-0">
          {count} active {count === 1 ? 'alert' : 'alerts'}
        </Badge>
      </div>

      {dismissError ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700"
        >
          {dismissError}
        </div>
      ) : null}

      {alertsQuery.isLoading ? (
        <LoadingState label="Checking overdue alerts..." />
      ) : alertsQuery.isError ? (
        <ErrorState
          message={getApiErrorMessage(
            alertsQuery.error,
            'Failed to load overdue alerts.'
          )}
          onRetry={() => void alertsQuery.refetch()}
        />
      ) : alerts.length === 0 ? (
        <EmptyState
          title="You're all caught up"
          description="No active overdue task alerts are pending for your assigned deliverables right now."
          action={
            <Link to="/my-tasks">
              <Button variant="outline" size="sm">
                Review Assigned Tasks
              </Button>
            </Link>
          }
        />
      ) : (
        <ul className="space-y-3">
          {alerts.map((alert) => {
            const isPending = dismissingId === alert.id;
            return (
              <li
                key={alert.id}
                className="rounded-xl border border-rose-200/80 bg-card p-4 shadow-xs transition-shadow hover:shadow-sm"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {alert.task.project ? (
                        <Link
                          to={`/projects/${alert.task.project.id}`}
                          className="inline-flex items-center gap-1 rounded-md border bg-secondary px-2 py-0.5 font-mono text-xs font-semibold text-slate-800 hover:bg-accent"
                        >
                          <FolderKanban className="h-3 w-3" />
                          <span>{alert.task.project.key}</span>
                        </Link>
                      ) : null}
                      <TaskStatusBadge status={alert.task.status} />
                      <TaskPriorityBadge priority={alert.task.priority} />
                      <Badge variant="danger" className="gap-1">
                        <AlertCircle className="h-3 w-3" />
                        <span>Overdue</span>
                      </Badge>
                    </div>

                    <Link
                      to={`/tasks/${alert.task.id}`}
                      className="block text-base font-semibold text-slate-900 hover:text-primary hover:underline"
                    >
                      {alert.task.title}
                    </Link>

                    <div className="flex flex-wrap items-center gap-4 pt-0.5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 text-rose-700">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>
                          Due {formatDisplayDate(alert.task.dueDate)}
                        </span>
                      </span>
                      <span>
                        Alert created {formatDisplayDate(alert.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Link to={`/tasks/${alert.task.id}`}>
                      <Button variant="outline" size="sm">
                        Open Task
                      </Button>
                    </Link>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isPending}
                      onClick={() => dismissMutation.mutate(alert.id)}
                      className="gap-1.5"
                    >
                      <BellOff className="h-3.5 w-3.5" />
                      <span>{isPending ? 'Dismissing...' : 'Dismiss'}</span>
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
