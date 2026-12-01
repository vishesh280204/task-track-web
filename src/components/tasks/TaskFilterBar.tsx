import { ArrowDownUp, RotateCcw, Search, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
} from '@/lib/taskUtils';
import { cn } from '@/lib/utils';
import { PublicUser } from '@/types/auth.types';
import { ProjectDTO } from '@/types/project.types';
import {
  SortOrder,
  TaskPriority,
  TaskSortField,
  TaskStatus,
} from '@/types/task.types';

export interface TaskFilterValues {
  search: string;
  project: string;
  statuses: TaskStatus[];
  assignee: string;
  priorities: TaskPriority[];
  overdue: '' | 'true' | 'false';
  includeArchived: boolean;
  sortBy: TaskSortField;
  sortOrder: SortOrder;
}

export const DEFAULT_TASK_FILTERS: TaskFilterValues = {
  search: '',
  project: '',
  statuses: [],
  assignee: '',
  priorities: [],
  overdue: '',
  includeArchived: false,
  sortBy: 'updatedAt',
  sortOrder: 'desc',
};

interface FilterOption<T extends string> {
  value: T;
  label: string;
}

interface FilterToggleGroupProps<T extends string> {
  label: string;
  options: FilterOption<T>[];
  selected: T[];
  onToggle: (value: T) => void;
}

function FilterToggleGroup<T extends string>({
  label,
  options,
  selected,
  onToggle,
}: FilterToggleGroupProps<T>) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-medium text-slate-700">
        <span>{label}</span>
        {selected.length > 0 ? (
          <span className="text-muted-foreground">{selected.length} selected</span>
        ) : (
          <span className="text-muted-foreground">Any</span>
        )}
      </div>
      <div
        role="group"
        aria-label={`Filter by ${label.toLowerCase()}`}
        className="flex flex-wrap gap-1.5"
      >
        {options.map((option) => {
          const active = selected.includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(option.value)}
              className={cn(
                'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                active
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'bg-card text-slate-600 hover:bg-accent hover:text-slate-900'
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function toggleArrayItem<T extends string>(items: T[], target: T): T[] {
  return items.includes(target)
    ? items.filter((item) => item !== target)
    : [...items, target];
}

export function hasActiveTaskFilters(filters: TaskFilterValues): boolean {
  return Boolean(
    filters.search.trim() ||
      filters.project ||
      filters.statuses.length > 0 ||
      filters.assignee ||
      filters.priorities.length > 0 ||
      filters.overdue ||
      filters.includeArchived ||
      filters.sortBy !== DEFAULT_TASK_FILTERS.sortBy ||
      filters.sortOrder !== DEFAULT_TASK_FILTERS.sortOrder
  );
}

interface TaskFilterBarProps {
  values: TaskFilterValues;
  projects: ProjectDTO[];
  users: PublicUser[];
  onChange: (next: Partial<TaskFilterValues>) => void;
  onReset: () => void;
}

const STATUS_OPTIONS: FilterOption<TaskStatus>[] = TASK_STATUSES.map(
  (status) => ({
    value: status,
    label: TASK_STATUS_LABELS[status],
  })
);

const PRIORITY_OPTIONS: FilterOption<TaskPriority>[] = TASK_PRIORITIES.map(
  (priority) => ({
    value: priority,
    label: priority,
  })
);

/**
 * Multi-criteria server filter, search, and sort controls for the Global Tasks view.
 */
export function TaskFilterBar({
  values,
  projects,
  users,
  onChange,
  onReset,
}: TaskFilterBarProps) {
  const [searchInput, setSearchInput] = useState(values.search);
  const debounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSearchInput(values.search);
  }, [values.search]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const clearPendingDebounce = () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  };

  const handleSearchInputChange = (nextValue: string) => {
    setSearchInput(nextValue);
    clearPendingDebounce();
    debounceTimerRef.current = window.setTimeout(() => {
      onChange({ search: nextValue });
    }, 300);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    clearPendingDebounce();
    onChange({ search: searchInput });
  };

  const handleClearSearch = () => {
    clearPendingDebounce();
    setSearchInput('');
    onChange({ search: '' });
  };

  const filtersActive = hasActiveTaskFilters(values);

  return (
    <section
      aria-label="Task search and filters"
      className="space-y-4 rounded-xl border bg-card p-4 shadow-xs"
    >
      <form
        onSubmit={handleSearchSubmit}
        className="flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label="Search tasks"
            placeholder="Search titles and descriptions..."
            value={searchInput}
            onChange={(e) => handleSearchInputChange(e.target.value)}
            className="pl-9 pr-8"
          />
          {searchInput ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={handleClearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <Button type="submit" size="sm">
            Search
          </Button>
          {filtersActive ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                clearPendingDebounce();
                setSearchInput('');
                onReset();
              }}
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Filters</span>
            </Button>
          ) : null}
        </div>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-1">
          <label
            htmlFor="filter-project"
            className="block text-xs font-medium text-slate-700"
          >
            Project
          </label>
          <Select
            id="filter-project"
            aria-label="Filter by project"
            value={values.project}
            onChange={(e) => onChange({ project: e.target.value })}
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

        <div className="space-y-1">
          <label
            htmlFor="filter-assignee"
            className="block text-xs font-medium text-slate-700"
          >
            Assignee
          </label>
          <Select
            id="filter-assignee"
            aria-label="Filter by assignee"
            value={values.assignee}
            onChange={(e) => onChange({ assignee: e.target.value })}
          >
            <option value="">Anyone</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name} ({user.role})
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="filter-overdue"
            className="block text-xs font-medium text-slate-700"
          >
            Due status
          </label>
          <Select
            id="filter-overdue"
            aria-label="Filter by due status"
            value={values.overdue}
            onChange={(e) =>
              onChange({ overdue: e.target.value as '' | 'true' | 'false' })
            }
          >
            <option value="">All tasks</option>
            <option value="true">Overdue only</option>
            <option value="false">Not overdue</option>
          </Select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="filter-sort-by"
            className="block text-xs font-medium text-slate-700"
          >
            Sort by
          </label>
          <Select
            id="filter-sort-by"
            aria-label="Sort by"
            value={values.sortBy}
            onChange={(e) =>
              onChange({ sortBy: e.target.value as TaskSortField })
            }
          >
            <option value="updatedAt">Last updated</option>
            <option value="dueDate">Due date</option>
            <option value="priority">Priority</option>
          </Select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="filter-sort-order"
            className="block text-xs font-medium text-slate-700"
          >
            Sort order
          </label>
          <Select
            id="filter-sort-order"
            aria-label="Sort order"
            value={values.sortOrder}
            onChange={(e) =>
              onChange({ sortOrder: e.target.value as SortOrder })
            }
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </Select>
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t pt-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid gap-4 sm:grid-cols-2 lg:flex lg:flex-wrap lg:gap-6">
          <FilterToggleGroup
            label="Status"
            options={STATUS_OPTIONS}
            selected={values.statuses}
            onToggle={(status) =>
              onChange({
                statuses: toggleArrayItem(values.statuses, status),
              })
            }
          />
          <FilterToggleGroup
            label="Priority"
            options={PRIORITY_OPTIONS}
            selected={values.priorities}
            onToggle={(priority) =>
              onChange({
                priorities: toggleArrayItem(values.priorities, priority),
              })
            }
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={values.includeArchived}
              onChange={(e) =>
                onChange({ includeArchived: e.target.checked })
              }
              className="h-4 w-4 rounded border-input text-primary"
            />
            <span>Include archived projects</span>
          </label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() =>
              onChange({
                sortOrder: values.sortOrder === 'desc' ? 'asc' : 'desc',
              })
            }
            className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-slate-900"
          >
            <ArrowDownUp className="h-3.5 w-3.5" />
            <span>{values.sortOrder === 'desc' ? 'Desc' : 'Asc'}</span>
          </Button>
        </div>
      </div>
    </section>
  );
}
