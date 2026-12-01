import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getApiErrorMessage } from '@/api/client';
import { fetchProjects } from '@/api/projects';
import { exportTasksCsv, fetchTasks } from '@/api/tasks';
import { fetchUsers } from '@/api/users';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination } from '@/components/common/Pagination';
import {
  BulkTaskResultBanner,
  BulkTaskSummaryState,
  BulkTaskToolbar,
} from '@/components/tasks/BulkTaskToolbar';
import {
  DEFAULT_TASK_FILTERS,
  TaskFilterBar,
  TaskFilterValues,
  hasActiveTaskFilters,
} from '@/components/tasks/TaskFilterBar';
import { TaskSummaryCard } from '@/components/tasks/TaskSummaryCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TASK_PRIORITIES, TASK_STATUSES } from '@/lib/taskUtils';
import {
  ListTasksParams,
  SortOrder,
  TaskDTO,
  TaskPriority,
  TaskSortField,
  TaskStatus,
} from '@/types/task.types';

const DEFAULT_PAGE_SIZE = 20;
const VALID_SORT_FIELDS: TaskSortField[] = ['dueDate', 'priority', 'updatedAt'];

function parseEnumList<T extends string>(
  raw: string | null,
  allowed: readonly T[]
): T[] {
  if (!raw) {
    return [];
  }
  const allowedSet = new Set<string>(allowed);
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter((item): item is T => allowedSet.has(item));
}

function parsePositiveInt(raw: string | null, fallback: number): number {
  if (!raw) {
    return fallback;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : fallback;
}

function readStateFromSearchParams(params: URLSearchParams): {
  filters: TaskFilterValues;
  page: number;
  limit: number;
} {
  const sortByRaw = params.get('sortBy');
  const sortBy: TaskSortField = VALID_SORT_FIELDS.includes(
    sortByRaw as TaskSortField
  )
    ? (sortByRaw as TaskSortField)
    : DEFAULT_TASK_FILTERS.sortBy;

  const sortOrderRaw = params.get('sortOrder');
  const sortOrder: SortOrder =
    sortOrderRaw === 'asc' || sortOrderRaw === 'desc'
      ? sortOrderRaw
      : DEFAULT_TASK_FILTERS.sortOrder;

  const overdueRaw = params.get('overdue');
  const overdue: '' | 'true' | 'false' =
    overdueRaw === 'true' || overdueRaw === 'false' ? overdueRaw : '';

  const limit = Math.min(100, parsePositiveInt(params.get('limit'), DEFAULT_PAGE_SIZE));

  return {
    filters: {
      search: params.get('search') ?? '',
      project: params.get('project') ?? '',
      statuses: parseEnumList<TaskStatus>(params.get('status'), TASK_STATUSES),
      assignee: params.get('assignee') ?? '',
      priorities: parseEnumList<TaskPriority>(
        params.get('priority'),
        TASK_PRIORITIES
      ),
      overdue,
      includeArchived: params.get('includeArchived') === 'true',
      sortBy,
      sortOrder,
    },
    page: parsePositiveInt(params.get('page'), 1),
    limit,
  };
}

function writeStateToSearchParams(
  filters: TaskFilterValues,
  page: number,
  limit: number
): URLSearchParams {
  const next = new URLSearchParams();

  if (filters.search.trim()) {
    next.set('search', filters.search.trim());
  }
  if (filters.project) {
    next.set('project', filters.project);
  }
  if (filters.statuses.length > 0) {
    next.set('status', filters.statuses.join(','));
  }
  if (filters.assignee) {
    next.set('assignee', filters.assignee);
  }
  if (filters.priorities.length > 0) {
    next.set('priority', filters.priorities.join(','));
  }
  if (filters.overdue) {
    next.set('overdue', filters.overdue);
  }
  if (filters.includeArchived) {
    next.set('includeArchived', 'true');
  }
  if (filters.sortBy !== DEFAULT_TASK_FILTERS.sortBy) {
    next.set('sortBy', filters.sortBy);
  }
  if (filters.sortOrder !== DEFAULT_TASK_FILTERS.sortOrder) {
    next.set('sortOrder', filters.sortOrder);
  }
  if (page > 1) {
    next.set('page', String(page));
  }
  if (limit !== DEFAULT_PAGE_SIZE) {
    next.set('limit', String(limit));
  }

  return next;
}

export function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedTasksById, setSelectedTasksById] = useState<
    Record<string, TaskDTO>
  >({});
  const [bulkSummary, setBulkSummary] = useState<BulkTaskSummaryState | null>(
    null
  );
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const { filters, page, limit } = useMemo(
    () => readStateFromSearchParams(searchParams),
    [searchParams]
  );

  const queryParams: ListTasksParams = useMemo(
    () => ({
      search: filters.search.trim() || undefined,
      project: filters.project || undefined,
      status: filters.statuses.length > 0 ? filters.statuses : undefined,
      assignee: filters.assignee || undefined,
      priority: filters.priorities.length > 0 ? filters.priorities : undefined,
      overdue: filters.overdue || undefined,
      includeArchived: filters.includeArchived,
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder,
      page,
      limit,
    }),
    [filters, page, limit]
  );

  const projectsQuery = useQuery({
    queryKey: ['projects', filters.includeArchived ? 'all' : 'active'],
    queryFn: () => fetchProjects(filters.includeArchived ? 'all' : 'active'),
  });

  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: () => fetchUsers(),
  });

  const tasksQuery = useQuery({
    queryKey: ['tasks', queryParams],
    queryFn: () => fetchTasks(queryParams),
    placeholderData: keepPreviousData,
  });

  const projects = projectsQuery.data ?? [];
  const users = usersQuery.data ?? [];
  const result = tasksQuery.data;
  const tasks = result?.tasks ?? [];
  const total = result?.total ?? 0;
  const totalPages = result?.totalPages ?? 0;

  const handleFiltersChange = (partial: Partial<TaskFilterValues>) => {
    const nextFilters: TaskFilterValues = {
      ...filters,
      ...partial,
    };

    if (partial.includeArchived === false && nextFilters.project) {
      const selectedProject = projects.find(
        (project) => project.id === nextFilters.project
      );
      if (selectedProject?.archived) {
        nextFilters.project = '';
      }
    }

    setSearchParams(writeStateToSearchParams(nextFilters, 1, limit), {
      replace: true,
    });
  };

  const handleResetFilters = () => {
    setSearchParams(
      writeStateToSearchParams(DEFAULT_TASK_FILTERS, 1, limit),
      { replace: true }
    );
  };

  const handlePageChange = (nextPage: number) => {
    setSearchParams(
      writeStateToSearchParams(filters, Math.max(1, nextPage), limit),
      { replace: true }
    );
  };

  const handleLimitChange = (nextLimit: number) => {
    setSearchParams(
      writeStateToSearchParams(filters, 1, nextLimit),
      { replace: true }
    );
  };

  const selectedTasks = useMemo(
    () => Object.values(selectedTasksById),
    [selectedTasksById]
  );

  const allVisibleSelected =
    tasks.length > 0 && tasks.every((task) => Boolean(selectedTasksById[task.id]));

  const handleToggleTaskSelection = (task: TaskDTO) => {
    setSelectedTasksById((prev) => {
      if (prev[task.id]) {
        const next = { ...prev };
        delete next[task.id];
        return next;
      }
      return { ...prev, [task.id]: task };
    });
  };

  const handleToggleSelectAllVisible = () => {
    setSelectedTasksById((prev) => {
      const next = { ...prev };
      if (allVisibleSelected) {
        for (const task of tasks) {
          delete next[task.id];
        }
      } else {
        for (const task of tasks) {
          next[task.id] = task;
        }
      }
      return next;
    });
  };

  const handleBulkComplete = (summaryState: BulkTaskSummaryState) => {
    setBulkSummary(summaryState);
    if (summaryState.response.summary.failed === 0) {
      setSelectedTasksById({});
      return;
    }

    const failedIds = new Set(
      summaryState.response.results
        .filter((item) => !item.success)
        .map((item) => item.taskId)
    );
    setSelectedTasksById((prev) => {
      const next: Record<string, TaskDTO> = {};
      for (const [id, task] of Object.entries(prev)) {
        if (failedIds.has(id)) {
          next[id] = task;
        }
      }
      return next;
    });
  };

  const handleExportCsv = async () => {
    setIsExporting(true);
    setExportError(null);
    try {
      await exportTasksCsv(queryParams);
    } catch (err) {
      setExportError(
        getApiErrorMessage(err, 'Failed to export tasks to CSV.')
      );
    } finally {
      setIsExporting(false);
    }
  };

  const filtersActive = hasActiveTaskFilters(filters);

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Tasks"
        description="Search, multi-filter, sort, bulk edit, and export every task across your accessible projects."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isExporting || tasksQuery.isLoading}
              onClick={() => void handleExportCsv()}
              className="gap-1.5"
            >
              <Download className="h-4 w-4" />
              <span>{isExporting ? 'Exporting...' : 'Export CSV'}</span>
            </Button>
            <Link to="/my-tasks">
              <Button variant="outline" size="sm">
                View My Tasks
              </Button>
            </Link>
          </div>
        }
      />

      {exportError ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700"
        >
          {exportError}
        </div>
      ) : null}

      <TaskFilterBar
        values={filters}
        projects={projects}
        users={users}
        onChange={handleFiltersChange}
        onReset={handleResetFilters}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-700">
          {tasks.length > 0 ? (
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                aria-label="Select all visible tasks"
                checked={allVisibleSelected}
                onChange={handleToggleSelectAllVisible}
                className="h-4 w-4 rounded border-input text-primary"
              />
              <span>Select all on page</span>
            </label>
          ) : null}
          <Badge variant="secondary">
            {total} {total === 1 ? 'match' : 'matches'}
          </Badge>
          {filtersActive ? (
            <span className="text-xs text-muted-foreground">
              Filtered view active
            </span>
          ) : null}
          {tasksQuery.isFetching && !tasksQuery.isLoading ? (
            <span className="text-xs text-muted-foreground">Updating...</span>
          ) : null}
        </div>
      </div>

      <BulkTaskToolbar
        selectedTasks={selectedTasks}
        users={users}
        onClearSelection={() => setSelectedTasksById({})}
        onBulkComplete={handleBulkComplete}
      />

      {bulkSummary ? (
        <BulkTaskResultBanner
          summaryState={bulkSummary}
          onDismiss={() => setBulkSummary(null)}
        />
      ) : null}

      {tasksQuery.isLoading ? (
        <LoadingState label="Searching tasks..." />
      ) : tasksQuery.isError ? (
        <ErrorState
          message={getApiErrorMessage(tasksQuery.error, 'Failed to load tasks.')}
          onRetry={() => void tasksQuery.refetch()}
        />
      ) : tasks.length === 0 ? (
        <EmptyState
          title="No tasks match your search"
          description={
            filtersActive
              ? 'Try widening your filters, enabling archived projects, or clearing the search query.'
              : 'Create a project and add tasks to see them indexed here.'
          }
          action={
            filtersActive ? (
              <Button variant="outline" size="sm" onClick={handleResetFilters}>
                Reset Filters
              </Button>
            ) : (
              <Link to="/projects">
                <Button variant="outline" size="sm">
                  View Projects
                </Button>
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          <ul className="space-y-3">
            {tasks.map((task) => (
              <TaskSummaryCard
                key={task.id}
                task={task}
                showAssignees
                showUpdatedAt
                leadingSlot={
                  <input
                    type="checkbox"
                    aria-label={`Select task ${task.title}`}
                    checked={Boolean(selectedTasksById[task.id])}
                    onChange={() => handleToggleTaskSelection(task)}
                    className="h-4 w-4 rounded border-input text-primary"
                  />
                }
              />
            ))}
          </ul>

          <Pagination
            page={result?.page ?? page}
            limit={result?.limit ?? limit}
            total={total}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            onLimitChange={handleLimitChange}
          />
        </div>
      )}
    </div>
  );
}
