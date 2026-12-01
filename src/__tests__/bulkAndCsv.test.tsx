import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as alertsApi from '@/api/alerts';
import * as projectsApi from '@/api/projects';
import * as tasksApi from '@/api/tasks';
import * as usersApi from '@/api/users';
import { apiClient, fetchApiHealth } from '@/api/client';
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
  status: 'InReview',
  preBlockedStatus: null,
  priority: 'Critical',
  dueDate: '2026-12-20T12:00:00.000Z',
  completedAt: null,
  position: 0,
  allowedTransitions: ['Done', 'InProgress', 'Blocked'],
  blockedBy: [],
  assignees: [MEMBER_SAM],
  createdAt: '2026-11-29T00:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const TASK_TWO: TaskDTO = {
  ...TASK_ONE,
  id: 'task-2',
  title: 'Verify tax rate rounding',
  status: 'InReview',
  allowedTransitions: ['Done', 'InProgress'],
  blockedBy: [
    {
      id: 'task-99',
      title: 'Confirm locale rules',
      status: 'InProgress',
      priority: 'High',
    },
  ],
};

function renderTasksPage(initialEntry = '/tasks') {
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

describe('Module 07 Frontend Bulk Operations & CSV Export', () => {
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
    vi.spyOn(projectsApi, 'fetchProjects').mockResolvedValue([ACTIVE_PROJECT]);
    vi.spyOn(usersApi, 'fetchUsers').mockResolvedValue([
      MANAGER_USER,
      MEMBER_SAM,
    ]);
    vi.spyOn(tasksApi, 'fetchTasks').mockResolvedValue({
      tasks: [TASK_ONE, TASK_TWO],
      total: 2,
      page: 1,
      limit: 20,
      totalPages: 1,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('supports multi-selection, bulk status updates with partial failure reporting, and keeps failed tasks selected', async () => {
    const bulkSpy = vi
      .spyOn(tasksApi, 'bulkUpdateTasks')
      .mockResolvedValueOnce({
        results: [
          { taskId: 'task-1', success: true },
          {
            taskId: 'task-2',
            success: false,
            error: 'Complete unfinished blocking tasks before moving to Done',
          },
        ],
        summary: {
          total: 2,
          succeeded: 1,
          failed: 1,
        },
      })
      .mockResolvedValueOnce({
        results: [{ taskId: 'task-2', success: true }],
        summary: {
          total: 1,
          succeeded: 1,
          failed: 0,
        },
      });

    const user = userEvent.setup();
    renderTasksPage();

    expect(
      await screen.findByText('Build invoice PDF export')
    ).toBeInTheDocument();

    // Select all visible tasks
    await user.click(screen.getByLabelText('Select all visible tasks'));
    expect(screen.getByText('2 tasks selected')).toBeInTheDocument();

    // Apply Done status across selected batch -> partial failure
    await user.selectOptions(screen.getByLabelText('Target status'), 'Done');
    await user.click(
      screen.getByRole('button', { name: 'Apply to Selected' })
    );

    await waitFor(() => {
      expect(bulkSpy).toHaveBeenNthCalledWith(1, {
        taskIds: ['task-1', 'task-2'],
        action: 'status',
        value: 'Done',
      });
    });

    expect(await screen.findByText('1 task updated, 1 failed.')).toBeInTheDocument();
    expect(
      screen.getByText('Complete unfinished blocking tasks before moving to Done')
    ).toBeInTheDocument();
    // Succeeded task deselected while failed task stays selected for quick retry
    expect(screen.getByText('1 task selected')).toBeInTheDocument();

    // Retry failed task with Clear due date
    await user.selectOptions(screen.getByLabelText('Bulk action'), 'dueDate');
    await user.click(
      screen.getByRole('button', { name: 'Apply to Selected' })
    );
    expect(
      screen.getByText(
        'Pick a due date or check "Clear due date" before applying.'
      )
    ).toBeInTheDocument();

    await user.click(screen.getByLabelText('Clear due date'));
    await user.click(
      screen.getByRole('button', { name: 'Apply to Selected' })
    );

    await waitFor(() => {
      expect(bulkSpy).toHaveBeenNthCalledWith(2, {
        taskIds: ['task-2'],
        action: 'dueDate',
        value: null,
      });
    });

    expect(await screen.findByText('1 task updated.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Bulk task actions')).not.toBeInTheDocument();

    await user.click(screen.getByLabelText('Dismiss bulk result'));
    expect(screen.queryByText('1 task updated.')).not.toBeInTheDocument();
  });

  it('supports bulk assign/unassign and CSV export with active filter params and error handling', async () => {
    const bulkSpy = vi
      .spyOn(tasksApi, 'bulkUpdateTasks')
      .mockResolvedValue({
        results: [{ taskId: 'task-1', success: true }],
        summary: { total: 1, succeeded: 1, failed: 0 },
      });

    const exportSpy = vi
      .spyOn(tasksApi, 'exportTasksCsv')
      .mockResolvedValueOnce('tasks-export.csv')
      .mockRejectedValueOnce(new Error('Export service unavailable'));

    const user = userEvent.setup();
    renderTasksPage('/tasks?search=invoice&status=InReview&page=2&limit=10');

    expect(
      await screen.findByText('Build invoice PDF export')
    ).toBeInTheDocument();

    await user.click(screen.getByLabelText('Select task Build invoice PDF export'));
    await user.selectOptions(screen.getByLabelText('Bulk action'), 'assign');
    await user.selectOptions(
      screen.getByLabelText('Target user'),
      MEMBER_SAM.id
    );
    await user.click(
      screen.getByRole('button', { name: 'Apply to Selected' })
    );

    await waitFor(() => {
      expect(bulkSpy).toHaveBeenCalledWith({
        taskIds: ['task-1'],
        action: 'assign',
        value: MEMBER_SAM.id,
      });
    });

    // Export CSV uses current filter state
    await user.click(screen.getByRole('button', { name: 'Export CSV' }));
    await waitFor(() => {
      expect(exportSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          search: 'invoice',
          status: ['InReview'],
          page: 2,
          limit: 10,
        })
      );
    });

    // Export error surfaces cleanly
    await user.click(screen.getByRole('button', { name: 'Export CSV' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Export service unavailable'
    );
  });

  it('strips pagination params and triggers blob download in exportTasksCsv', async () => {
    const csvBlob = new Blob(['ID,Title\n1,Sample Task\n'], {
      type: 'text/csv',
    });
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: csvBlob,
      headers: {
        'content-disposition': 'attachment; filename="filtered-tasks.csv"',
      },
    } as never);

    const originalCreateObjectURL = Object.getOwnPropertyDescriptor(
      URL,
      'createObjectURL'
    );
    const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(
      URL,
      'revokeObjectURL'
    );
    const createObjectUrlMock = vi.fn(() => 'blob:http://localhost/tasks');
    const revokeObjectUrlMock = vi.fn();

    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectUrlMock,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: revokeObjectUrlMock,
    });

    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    try {
      const filename = await tasksApi.exportTasksCsv({
        search: 'invoice',
        status: ['InProgress', 'InReview'],
        sortBy: 'dueDate',
        sortOrder: 'asc',
        page: 3,
        limit: 50,
      });

      expect(filename).toBe('filtered-tasks.csv');
      expect(getSpy).toHaveBeenCalledWith('/tasks/export', {
        params: {
          search: 'invoice',
          status: 'InProgress,InReview',
          sortBy: 'dueDate',
          sortOrder: 'asc',
        },
        responseType: 'blob',
      });
      expect(createObjectUrlMock).toHaveBeenCalledWith(csvBlob);
      expect(anchorClickSpy).toHaveBeenCalledTimes(1);
      expect(revokeObjectUrlMock).toHaveBeenCalledWith(
        'blob:http://localhost/tasks'
      );
    } finally {
      if (originalCreateObjectURL) {
        Object.defineProperty(URL, 'createObjectURL', originalCreateObjectURL);
      } else {
        delete (URL as unknown as Record<string, unknown>).createObjectURL;
      }
      if (originalRevokeObjectURL) {
        Object.defineProperty(URL, 'revokeObjectURL', originalRevokeObjectURL);
      } else {
        delete (URL as unknown as Record<string, unknown>).revokeObjectURL;
      }
    }
  });
});
