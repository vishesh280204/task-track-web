import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getApiErrorMessage } from '@/api/client';
import { fetchDashboardStats } from '@/api/dashboard';
import { fetchProjects } from '@/api/projects';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import { AssigneeWorkloadCard } from '@/components/dashboard/AssigneeWorkloadCard';
import { DashboardKpiGrid } from '@/components/dashboard/DashboardKpiGrid';
import { StatusBreakdownChart } from '@/components/dashboard/StatusBreakdownChart';
import { WeeklyCompletionsChart } from '@/components/dashboard/WeeklyCompletionsChart';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';

export function DashboardPage() {
  const [projectFilter, setProjectFilter] = useState<string>('');
  const [includeArchived, setIncludeArchived] = useState<boolean>(false);

  const projectsQuery = useQuery({
    queryKey: ['projects', includeArchived ? 'all' : 'active'],
    queryFn: () => fetchProjects(includeArchived ? 'all' : 'active'),
  });

  const dashboardQuery = useQuery({
    queryKey: ['dashboard', projectFilter, includeArchived],
    queryFn: () =>
      fetchDashboardStats({
        project: projectFilter || undefined,
        includeArchived,
      }),
  });

  const projects = projectsQuery.data ?? [];

  const handleToggleArchived = (checked: boolean) => {
    setIncludeArchived(checked);
    if (!checked && projectFilter) {
      const selected = projects.find((p) => p.id === projectFilter);
      if (selected?.archived) {
        setProjectFilter('');
      }
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Executive portfolio KPIs, status distribution, team workload, and 8-week completion trend."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/projects">
              <Button variant="outline" size="sm">
                Browse Projects
              </Button>
            </Link>
            <Link to="/tasks">
              <Button size="sm">Explore Tasks</Button>
            </Link>
          </div>
        }
      />

      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
          <label
            htmlFor="dashboard-project-filter"
            className="text-xs font-medium text-slate-700"
          >
            Scope by project
          </label>
          <Select
            id="dashboard-project-filter"
            aria-label="Filter dashboard by project"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="sm:w-72"
          >
            <option value="">All accessible projects</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.key} — {project.name}
                {project.archived ? ' (Archived)' : ''}
              </option>
            ))}
          </Select>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(e) => handleToggleArchived(e.target.checked)}
            className="h-4 w-4 rounded border-input text-primary"
          />
          <span>Include archived projects</span>
        </label>
      </div>

      {dashboardQuery.isLoading ? (
        <LoadingState label="Loading dashboard metrics..." />
      ) : dashboardQuery.isError || !dashboardQuery.data ? (
        <ErrorState
          message={getApiErrorMessage(
            dashboardQuery.error,
            'Failed to load dashboard statistics.'
          )}
          onRetry={() => void dashboardQuery.refetch()}
        />
      ) : (
        <div className="space-y-6">
          <DashboardKpiGrid
            stats={dashboardQuery.data}
            projectId={projectFilter || undefined}
            includeArchived={includeArchived}
          />

          <div className="grid gap-6 lg:grid-cols-2">
            <StatusBreakdownChart
              byStatus={dashboardQuery.data.byStatus}
              projectId={projectFilter || undefined}
              includeArchived={includeArchived}
            />
            <WeeklyCompletionsChart
              weeklyCompletions={dashboardQuery.data.weeklyCompletions}
            />
          </div>

          <AssigneeWorkloadCard
            byAssignee={dashboardQuery.data.byAssignee}
            projectId={projectFilter || undefined}
            includeArchived={includeArchived}
          />
        </div>
      )}
    </div>
  );
}
