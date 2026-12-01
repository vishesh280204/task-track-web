import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as alertsApi from '@/api/alerts';
import * as projectsApi from '@/api/projects';
import * as tasksApi from '@/api/tasks';
import * as usersApi from '@/api/users';
import { fetchApiHealth } from '@/api/client';
import { buildTaskQueryParams } from '@/api/tasks';
import { AppRoutes } from '@/App';
import { PublicUser } from '@/types/auth.types';
import { ProjectDTO } from '@/types/project.types';
import { TaskDTO } from '@/types/task.types';

vi.mock('@/api/client', async () => {
  const actual = await vi.importActual<typeof import('@/api/client')>(
    '@/api/client'
  );
  return {
    ...actual,
    fetchApiHealth: vi.fn(),
  };
});

const MANAGER_USER: PublicUser = {
  id: 'u-mgr-1',
  name: 'Maya Lin',
  email: 'maya.manager@tasktrack.dev',
  role: 'manager',
  createdAt: '2026-11-29T00:00:00.000Z',
  updatedAt: '2026-11-29T00:00:00.000Z',
};

const MEMBER_SAM: PublicUser = {
  id: 'u-mem-1',
  name: 'Sam Rivera',
  email: 'sam.member@tasktrack.dev',
  role: 'member',
  createdAt: '2026-11-29T00:00:00.000Z',
  updatedAt: '2026-11-29T00:00:00.000Z',
};

const ACTIVE_PROJECT: ProjectDTO = {
  id: 'proj-1',
  key: 'FIN',
  name: 'FinTech Portal',
  description: 'Client billing redesign',
  owner: {
    id: MANAGER_USER.id,
    name: MANAGER_USER.name,
    email: MANAGER_USER.email,
    role: MANAGER_USER.role,
  },
  archived: false,
  createdAt: '2026-11-29T00:00:00.000Z',
  updatedAt: '2026-11-29T00:00:00.000Z',
};

const ARCHIVED_PROJECT: ProjectDTO = {
  ...ACTIVE_PROJECT,
  id: 'proj-2',
  key: 'LEG',
  name: 'Legacy CRM',
  archived: true,
};

const TASK_ONE: TaskDTO = {
  id: 'task-1',
  projectId: 'proj-1',
  project: {
    id: 'proj-1',
    key: 'FIN',
    name: 'FinTech Portal',
    archived: false,
  },
  title: 'Build invoice PDF export',
  description: 'Generate downloadable PDF statements.',
  status: 'InProgress',
  preBlockedStatus: null,
  priority: 'Critical',
  dueDate: '2025-01-10T12:00:00.000Z',
  completedAt: null,
  position: 0,
  allowedTransitions: ['InReview', 'Blocked'],
  blockedBy: [],
  assignees: [MEMBER_SAM],
  createdAt: '2026-11-29T00:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const TASK_TWO: TaskDTO = {
  ...TASK_ONE,
  id: 'task-2',
  title: 'Verify tax rate rounding',
  description: 'Ensure cents round cleanly.',
  status: 'Backlog',
  priority: 'High',
  dueDate: '2027-03-01T12:00:00.000Z',
  allowedTransitions: ['InProgress'],
  assignees: [],
};

const TASK_PAGE_2: TaskDTO = {
  ...TASK_ONE,
  id: 'task-3',
  projectId: 'proj-2',
  project: {
    id: 'proj-2',
    key: 'LEG',
    name: 'Legacy CRM',
    archived: true,
  },
  title: 'Audit archive retention script',
  status: 'Done',
  priority: 'Low',
  dueDate: null,
  allowedTransitions: ['Backlog'],
};

function renderTasksRoute(initialEntry = '/tasks') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppRoutes
          initialUser={MANAGER_USER}
          initialTokens={{
            accessToken: 'tok-access',
            refreshToken: 'tok-refresh',
          }}
        />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Module 06 Frontend Global Search, Multi-Filter, Sort & Pagination', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.mocked(fetchApiHealth).mockResolvedValue({
      status: 'ok',
      uptime: 10,
      environment: 'test',
      database: { status: 'connected' },
      timestamp: '2026-11-29T00:00:00.000Z',
    });
    vi.spyOn(alertsApi, 'fetchAlertsCount').mockResolvedValue(0);
    vi.spyOn(usersApi, 'fetchUsers').mockResolvedValue([
      MANAGER_USER,
      MEMBER_SAM,
    ]);
  });

  it('serializes multi-filter, search, sort, and pagination params cleanly via buildTaskQueryParams', () => {
    expect(
      buildTaskQueryParams({
        search: '  invoice  ',
        project: 'proj-1',
        status: ['Backlog', 'InProgress'],
        assignee: 'u-mem-1',
        priority: ['High', 'Critical'],
        overdue: 'true',
        includeArchived: true,
        sortBy: 'dueDate',
        sortOrder: 'asc',
        page: 2,
        limit: 10,
      })
    ).toEqual({
      search: 'invoice',
      project: 'proj-1',
      status: 'Backlog,InProgress',
      assignee: 'u-mem-1',
      priority: 'High,Critical',
      overdue: 'true',
      includeArchived: 'true',
      sortBy: 'dueDate',
      sortOrder: 'asc',
      page: '2',
      limit: '10',
    });
  });

  it('sends combined search, multi-filters, archive toggle, sort, and resets page to 1 on filter changes', async () => {
    const fetchProjectsSpy = vi
      .spyOn(projectsApi, 'fetchProjects')
      .mockImplementation(async (filter = 'active') =>
        filter === 'all' ? [ACTIVE_PROJECT, ARCHIVED_PROJECT] : [ACTIVE_PROJECT]
      );

    const fetchTasksSpy = vi
      .spyOn(tasksApi, 'fetchTasks')
      .mockImplementation(async (params = {}) => {
        if (params.page === 2) {
          return {
            tasks: [TASK_PAGE_2],
            total: 3,
            page: 2,
            limit: 2,
            totalPages: 2,
          };
        }
        return {
          tasks: [TASK_ONE, TASK_TWO],
          total: 25,
          page: 1,
          limit: params.limit ?? 20,
          totalPages: 2,
        };
      });

    const user = userEvent.setup();
    renderTasksRoute('/tasks?page=2&limit=2');

    expect(
      await screen.findByText('Audit archive retention script')
    ).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    expect(fetchProjectsSpy).toHaveBeenCalledWith('active');
    expect(fetchTasksSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 2,
        limit: 2,
        includeArchived: false,
        sortBy: 'updatedAt',
        sortOrder: 'desc',
      })
    );

    // Next disabled on page 2, Previous navigates back to page 1
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Previous page' }));

    await waitFor(() => {
      expect(fetchTasksSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, limit: 2 })
      );
    });
    expect(
      await screen.findByText('Build invoice PDF export')
    ).toBeInTheDocument();
    expect(screen.getByText('25 matches')).toBeInTheDocument();
    expect(screen.getByText('Overdue')).toBeInTheDocument();
    expect(screen.getByText('Sam Rivera')).toBeInTheDocument();

    // Go back to page 2 and verify changing a filter resets page back to 1
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() => {
      expect(fetchTasksSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2 })
      );
    });

    await user.selectOptions(
      screen.getByLabelText('Filter by project'),
      'proj-1'
    );
    await waitFor(() => {
      expect(fetchTasksSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ project: 'proj-1', page: 1 })
      );
    });

    // Multi-select statuses & priorities
    await user.click(screen.getByRole('button', { name: 'Backlog' }));
    await user.click(screen.getByRole('button', { name: 'In Progress' }));
    await user.click(screen.getByRole('button', { name: 'High' }));
    await user.click(screen.getByRole('button', { name: 'Critical' }));

    await user.selectOptions(
      screen.getByLabelText('Filter by assignee'),
      'u-mem-1'
    );
    await user.selectOptions(
      screen.getByLabelText('Filter by due status'),
      'true'
    );
    await user.selectOptions(screen.getByLabelText('Sort by'), 'dueDate');
    await user.selectOptions(screen.getByLabelText('Sort order'), 'asc');
    await user.click(screen.getByLabelText('Include archived projects'));

    // Explicit search submit
    await user.type(screen.getByLabelText('Search tasks'), 'invoice');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => {
      expect(fetchProjectsSpy).toHaveBeenCalledWith('all');
      expect(fetchTasksSpy).toHaveBeenLastCalledWith({
        search: 'invoice',
        project: 'proj-1',
        status: ['Backlog', 'InProgress'],
        assignee: 'u-mem-1',
        priority: ['High', 'Critical'],
        overdue: 'true',
        includeArchived: true,
        sortBy: 'dueDate',
        sortOrder: 'asc',
        page: 1,
        limit: 2,
      });
    });

    // Reset filters restores defaults
    await user.click(screen.getByRole('button', { name: 'Reset Filters' }));
    await waitFor(() => {
      expect(fetchTasksSpy).toHaveBeenLastCalledWith({
        search: undefined,
        project: undefined,
        status: undefined,
        assignee: undefined,
        priority: undefined,
        overdue: undefined,
        includeArchived: false,
        sortBy: 'updatedAt',
        sortOrder: 'desc',
        page: 1,
        limit: 2,
      });
    });
  });

  it('handles empty search matches and server error retry states cleanly', async () => {
    vi.spyOn(projectsApi, 'fetchProjects').mockResolvedValue([ACTIVE_PROJECT]);

    let shouldFail = true;
    vi.spyOn(tasksApi, 'fetchTasks').mockImplementation(async () => {
      if (shouldFail) {
        throw new Error('Search index unavailable');
      }
      return {
        tasks: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      };
    });

    const user = userEvent.setup();
    renderTasksRoute('/tasks?search=nonexistent');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Search index unavailable'
    );

    shouldFail = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByText('No tasks match your search')
    ).toBeInTheDocument();
    expect(screen.getByText('0 matches')).toBeInTheDocument();
  });
});
