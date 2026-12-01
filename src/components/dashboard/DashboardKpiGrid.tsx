import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ListTodo,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { DashboardStatsDTO } from '@/types/dashboard.types';

export function buildTasksDrilldownUrl(
  extraParams: Record<string, string>,
  projectId?: string,
  includeArchived?: boolean
): string {
  const params = new URLSearchParams(extraParams);
  if (projectId) {
    params.set('project', projectId);
  }
  if (includeArchived) {
    params.set('includeArchived', 'true');
  }
  const qs = params.toString();
  return qs ? `/tasks?${qs}` : '/tasks';
}

interface DashboardKpiGridProps {
  stats: DashboardStatsDTO;
  projectId?: string;
  includeArchived?: boolean;
}

export function DashboardKpiGrid({
  stats,
  projectId,
  includeArchived,
}: DashboardKpiGridProps) {
  const kpis = [
    {
      label: 'Open Tasks',
      value: stats.openTasks,
      hint: 'Unfinished across active scope',
      to: buildTasksDrilldownUrl(
        { status: 'Backlog,InProgress,InReview,Blocked' },
        projectId,
        includeArchived
      ),
      icon: ListTodo,
      accent: 'text-slate-700',
      highlight: false,
    },
    {
      label: 'Overdue Tasks',
      value: stats.overdueTasks,
      hint:
        stats.overdueTasks > 0
          ? 'Past due date and still open'
          : 'No overdue tasks right now',
      to: buildTasksDrilldownUrl(
        { overdue: 'true' },
        projectId,
        includeArchived
      ),
      icon: AlertTriangle,
      accent: stats.overdueTasks > 0 ? 'text-rose-600' : 'text-slate-600',
      highlight: stats.overdueTasks > 0,
    },
    {
      label: 'Due This Week',
      value: stats.dueThisWeek,
      hint: 'Open tasks due in current UTC week',
      to: buildTasksDrilldownUrl(
        { sortBy: 'dueDate', sortOrder: 'asc' },
        projectId,
        includeArchived
      ),
      icon: CalendarClock,
      accent: 'text-amber-600',
      highlight: false,
    },
    {
      label: 'Completed This Week',
      value: stats.completedThisWeek,
      hint: 'Finished in current UTC week',
      to: buildTasksDrilldownUrl({ status: 'Done' }, projectId, includeArchived),
      icon: CheckCircle2,
      accent: 'text-emerald-600',
      highlight: false,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {kpis.map((kpi) => {
        const Icon = kpi.icon;
        return (
          <Link
            key={kpi.label}
            to={kpi.to}
            className="group block focus-visible:outline-none"
          >
            <Card
              className={cn(
                'h-full transition-all group-hover:border-primary/40 group-hover:shadow-md',
                kpi.highlight && 'border-rose-200 bg-rose-50/40'
              )}
            >
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                <CardDescription className="font-medium text-slate-600">
                  {kpi.label}
                </CardDescription>
                <Icon aria-hidden="true" className={cn('h-4 w-4', kpi.accent)} />
              </CardHeader>
              <CardContent className="space-y-1">
                <CardTitle
                  className={cn(
                    'text-3xl font-bold tracking-tight',
                    kpi.highlight ? 'text-rose-700' : 'text-slate-900'
                  )}
                >
                  {kpi.value}
                </CardTitle>
                <p className="text-xs text-muted-foreground">{kpi.hint}</p>
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
