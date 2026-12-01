import { Link } from 'react-router-dom';
import { buildTasksDrilldownUrl } from '@/components/dashboard/DashboardKpiGrid';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { AssigneeBreakdownItem } from '@/types/dashboard.types';

interface AssigneeWorkloadCardProps {
  byAssignee: AssigneeBreakdownItem[];
  projectId?: string;
  includeArchived?: boolean;
}

export function AssigneeWorkloadCard({
  byAssignee,
  projectId,
  includeArchived,
}: AssigneeWorkloadCardProps) {
  const maxTasks = Math.max(
    1,
    ...byAssignee.map((item) => item.taskCount)
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tasks per Assignee</CardTitle>
        <CardDescription>
          Workload across project team members, including open and overdue counts
        </CardDescription>
      </CardHeader>
      <CardContent>
        {byAssignee.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No project members found in the selected scope yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {byAssignee.map((item) => {
              const completedCount = Math.max(
                0,
                item.taskCount - item.openTaskCount
              );
              const openWidth = Math.round(
                (item.openTaskCount / maxTasks) * 100
              );
              const doneWidth = Math.round((completedCount / maxTasks) * 100);

              return (
                <li key={item.user.id}>
                  <Link
                    to={buildTasksDrilldownUrl(
                      { assignee: item.user.id },
                      projectId,
                      includeArchived
                    )}
                    className="block rounded-lg border bg-card p-3 transition-colors hover:border-primary/40 hover:bg-accent/50"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {item.user.name}
                        </span>
                        <Badge variant="outline" className="capitalize">
                          {item.user.role}
                        </Badge>
                        {item.overdueTaskCount > 0 ? (
                          <Badge variant="danger">
                            {item.overdueTaskCount} overdue
                          </Badge>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>
                          <strong className="font-semibold text-slate-900">
                            {item.openTaskCount}
                          </strong>{' '}
                          open
                        </span>
                        <span>
                          <strong className="font-semibold text-slate-900">
                            {item.taskCount}
                          </strong>{' '}
                          total
                        </span>
                      </div>
                    </div>

                    <div
                      aria-label={`${item.user.name}: ${item.openTaskCount} open of ${item.taskCount} tasks`}
                      className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-slate-100"
                    >
                      {item.openTaskCount > 0 ? (
                        <div
                          style={{ width: `${openWidth}%` }}
                          className="h-full bg-blue-500"
                        />
                      ) : null}
                      {completedCount > 0 ? (
                        <div
                          style={{ width: `${doneWidth}%` }}
                          className="h-full bg-emerald-500"
                        />
                      ) : null}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
