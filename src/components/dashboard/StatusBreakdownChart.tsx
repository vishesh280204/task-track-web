import { Link } from 'react-router-dom';
import { buildTasksDrilldownUrl } from '@/components/dashboard/DashboardKpiGrid';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { TASK_STATUSES, TASK_STATUS_LABELS } from '@/lib/taskUtils';
import { cn } from '@/lib/utils';
import { StatusBreakdown } from '@/types/dashboard.types';
import { TaskStatus } from '@/types/task.types';

const STATUS_COLORS: Record<TaskStatus, { bar: string; dot: string }> = {
  Backlog: { bar: 'bg-slate-400', dot: 'bg-slate-400' },
  InProgress: { bar: 'bg-blue-500', dot: 'bg-blue-500' },
  InReview: { bar: 'bg-amber-500', dot: 'bg-amber-500' },
  Done: { bar: 'bg-emerald-500', dot: 'bg-emerald-500' },
  Blocked: { bar: 'bg-rose-500', dot: 'bg-rose-500' },
};

interface StatusBreakdownChartProps {
  byStatus: StatusBreakdown;
  projectId?: string;
  includeArchived?: boolean;
}

export function StatusBreakdownChart({
  byStatus,
  projectId,
  includeArchived,
}: StatusBreakdownChartProps) {
  const total = TASK_STATUSES.reduce((sum, status) => sum + byStatus[status], 0);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Tasks by Status</CardTitle>
        <CardDescription>
          {total === 0
            ? 'No tasks indexed in the selected scope yet'
            : `Distribution across ${total} ${total === 1 ? 'task' : 'tasks'}`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          role="img"
          aria-label="Tasks by status stacked distribution bar"
          className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100"
        >
          {total === 0 ? (
            <div className="h-full w-full bg-slate-200" />
          ) : (
            TASK_STATUSES.map((status) => {
              const count = byStatus[status];
              if (count === 0) {
                return null;
              }
              const pct = (count / total) * 100;
              return (
                <div
                  key={status}
                  style={{ width: `${pct}%` }}
                  title={`${TASK_STATUS_LABELS[status]}: ${count}`}
                  className={cn('h-full transition-all', STATUS_COLORS[status].bar)}
                />
              );
            })
          )}
        </div>

        <ul className="space-y-2.5">
          {TASK_STATUSES.map((status) => {
            const count = byStatus[status];
            const percent = total > 0 ? Math.round((count / total) * 100) : 0;

            return (
              <li key={status}>
                <Link
                  to={buildTasksDrilldownUrl(
                    { status },
                    projectId,
                    includeArchived
                  )}
                  className="group block rounded-lg px-2 py-1.5 transition-colors hover:bg-accent"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-slate-700 group-hover:text-slate-900">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'h-2.5 w-2.5 rounded-full',
                          STATUS_COLORS[status].dot
                        )}
                      />
                      <span>{TASK_STATUS_LABELS[status]}</span>
                    </span>
                    <span className="font-mono text-slate-700">
                      <strong className="font-semibold text-slate-900">
                        {count}
                      </strong>{' '}
                      <span className="text-muted-foreground">({percent}%)</span>
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      style={{ width: `${percent}%` }}
                      className={cn(
                        'h-full rounded-full transition-all',
                        STATUS_COLORS[status].bar
                      )}
                    />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
