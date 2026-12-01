import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { WeeklyCompletionPoint } from '@/types/dashboard.types';

function formatShortWeekStart(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function formatWeekNumber(isoWeek: string): string {
  const parts = isoWeek.split('-');
  return parts[1] ?? isoWeek;
}

interface WeeklyCompletionsChartProps {
  weeklyCompletions: WeeklyCompletionPoint[];
}

export function WeeklyCompletionsChart({
  weeklyCompletions,
}: WeeklyCompletionsChartProps) {
  const totalCompleted = weeklyCompletions.reduce(
    (sum, point) => sum + point.count,
    0
  );
  const maxCount = Math.max(
    1,
    ...weeklyCompletions.map((point) => point.count)
  );

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle>Completed per Week</CardTitle>
          <CardDescription>
            Last 8 UTC ISO weeks of completed tasks
          </CardDescription>
        </div>
        <Badge variant="secondary">
          {totalCompleted} total (8 wks)
        </Badge>
      </CardHeader>
      <CardContent>
        {weeklyCompletions.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            Weekly completion history is not available yet.
          </p>
        ) : (
          <figure
            aria-label="Tasks completed per week over the last 8 weeks"
            className="space-y-3"
          >
            <div className="grid h-48 grid-cols-8 items-end gap-2 border-b pb-2 pt-4">
              {weeklyCompletions.map((point) => {
                const heightPercent =
                  point.count === 0
                    ? 4
                    : Math.max(10, Math.round((point.count / maxCount) * 100));

                return (
                  <div
                    key={point.week}
                    title={`${point.week} (from ${formatShortWeekStart(
                      point.weekStart
                    )}): ${point.count} completed`}
                    className="flex h-full flex-col items-center justify-end gap-1"
                  >
                    <span className="text-[11px] font-semibold text-slate-700">
                      {point.count}
                    </span>
                    <div className="flex w-full flex-1 items-end justify-center">
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className={cn(
                          'w-full max-w-[36px] rounded-t-md transition-all',
                          point.count > 0
                            ? 'bg-emerald-500 hover:bg-emerald-600'
                            : 'bg-slate-200'
                        )}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-8 gap-2 text-center">
              {weeklyCompletions.map((point) => (
                <div key={point.week} className="space-y-0.5">
                  <div className="text-[11px] font-medium text-slate-700">
                    {formatShortWeekStart(point.weekStart)}
                  </div>
                  <div className="text-[10px] font-mono text-muted-foreground">
                    {formatWeekNumber(point.week)}
                  </div>
                </div>
              ))}
            </div>

            {totalCompleted === 0 ? (
              <p className="text-center text-xs text-muted-foreground">
                No completed tasks recorded in the last 8 weeks for this scope.
              </p>
            ) : null}
          </figure>
        )}
      </CardContent>
    </Card>
  );
}
