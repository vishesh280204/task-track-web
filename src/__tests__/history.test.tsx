import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as alertsApi from '@/api/alerts';
import * as projectsApi from '@/api/projects';
import * as tasksApi from '@/api/tasks';
import { fetchApiHealth } from '@/api/client';
import { AppRoutes } from '@/App';
import { PublicUser } from '@/types/auth.types';
import { HistoryEntryDTO } from '@/types/history.types';
import { TaskDetailDTO } from '@/types/task.types';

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

const SAMPLE_TASK_DETAIL: TaskDetailDTO = {
  id: 'task-55',
  projectId: 'proj-1',
  project: {
    id: 'proj-1',
    key: 'FIN',
    name: 'FinTech Portal',
    archived: false,
  },
  title: 'Finalize audit trail UI',
  description: 'Display immutable chronological task changes.',
  status: 'InReview',
  preBlockedStatus: null,
  priority: 'High',
  dueDate: '2026-12-20T12:00:00.000Z',
  completedAt: null,
  position: 0,
  allowedTransitions: ['Done', 'InProgress', 'Blocked'],
  blockedBy: [],
  blocking: [],
  assignees: [MEMBER_SAM],
  createdAt: '2026-11-29T00:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const INITIAL_HISTORY: HistoryEntryDTO[] = [
  {
    id: 'hist-1',
    taskId: 'task-55',
    user: MANAGER_USER,
    action: 'created',
    field: null,
    oldValue: null,
    newValue: null,
    comment: null,
    createdAt: '2026-11-29T09:00:00.000Z',
  },
  {
    id: 'hist-2',
    taskId: 'task-55',
    user: MANAGER_USER,
    action: 'field_change',
    field: 'priority',
    oldValue: 'Medium',
    newValue: 'High',
    comment: null,
    createdAt: '2026-11-29T09:15:00.000Z',
  },
  {
    id: 'hist-3',
    taskId: 'task-55',
    user: MANAGER_USER,
    action: 'assigned',
    field: 'assignee',
    oldValue: null,
    newValue: {
      id: MEMBER_SAM.id,
      name: MEMBER_SAM.name,
      email: MEMBER_SAM.email,
    },
    comment: null,
    createdAt: '2026-11-29T09:30:00.000Z',
  },
  {
    id: 'hist-4',
    taskId: 'task-55',
    user: MEMBER_SAM,
    action: 'field_change',
    field: 'blockedBy',
    oldValue: null,
    newValue: { id: 'task-10', title: 'Approve API schema' },
    comment: null,
    createdAt: '2026-11-29T10:00:00.000Z',
  },
  {
    id: 'hist-5',
    taskId: 'task-55',
    user: MEMBER_SAM,
    action: 'status_change',
    field: 'status',
    oldValue: 'InProgress',
    newValue: 'InReview',
    comment: null,
    createdAt: '2026-11-30T11:00:00.000Z',
  },
  {
    id: 'hist-6',
    taskId: 'task-55',
    user: MANAGER_USER,
    action: 'comment',
    field: null,
    oldValue: null,
    newValue: null,
    comment: 'Verified all immutable diff events on staging.',
    createdAt: '2026-12-01T12:00:00.000Z',
  },
];

function renderTaskDetailRoute(user: PublicUser = MEMBER_SAM) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/tasks/task-55']}>
        <AppRoutes
          initialUser={user}
          initialTokens={{
            accessToken: 'tok-access',
            refreshToken: 'tok-refresh',
          }}
        />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Module 09 Frontend Immutable Task History & Comments', () => {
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
    vi.spyOn(tasksApi, 'fetchTaskById').mockResolvedValue(SAMPLE_TASK_DETAIL);
    vi.spyOn(tasksApi, 'fetchProjectTasks').mockResolvedValue([SAMPLE_TASK_DETAIL]);
    vi.spyOn(projectsApi, 'fetchProjectMembers').mockResolvedValue([
      { user: MANAGER_USER, joinedAt: '2026-11-29T00:00:00.000Z' },
      { user: MEMBER_SAM, joinedAt: '2026-11-29T00:00:00.000Z' },
    ]);
  });

  it('renders immutable chronological history events, filters changes vs comments, and appends new comments', async () => {
    let entries = [...INITIAL_HISTORY];
    vi.spyOn(tasksApi, 'fetchTaskHistory').mockImplementation(async () => entries);
    const addCommentSpy = vi
      .spyOn(tasksApi, 'addTaskComment')
      .mockImplementation(async (_tid, comment) => {
        const next: HistoryEntryDTO = {
          id: 'hist-7',
          taskId: 'task-55',
          user: MEMBER_SAM,
          action: 'comment',
          field: null,
          oldValue: null,
          newValue: null,
          comment,
          createdAt: '2026-12-01T14:00:00.000Z',
        };
        entries = [...entries, next];
        return next;
      });

    const user = userEvent.setup();
    renderTaskDetailRoute(MEMBER_SAM);

    expect(await screen.findByText('Created this task')).toBeInTheDocument();
    expect(
      screen.getByText('Changed priority from Medium to High')
    ).toBeInTheDocument();
    expect(screen.getByText('Assigned Sam Rivera')).toBeInTheDocument();
    expect(
      screen.getByText('Added blocker "Approve API schema"')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Changed status from In Progress to In Review')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Verified all immutable diff events on staging.')
    ).toBeInTheDocument();

    // No edit or delete controls on history items
    expect(
      screen.queryByRole('button', { name: /delete comment/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /edit comment/i })
    ).not.toBeInTheDocument();

    // Filter tabs: Comments only vs Changes only
    await user.click(screen.getByRole('button', { name: 'Comments (1)' }));
    expect(
      screen.getByText('Verified all immutable diff events on staging.')
    ).toBeInTheDocument();
    expect(screen.queryByText('Created this task')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'All (6)' }));
    expect(screen.getByText('Created this task')).toBeInTheDocument();

    // Client empty validation
    await user.click(screen.getByRole('button', { name: 'Post Comment' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Comment cannot be empty.'
    );
    expect(addCommentSpy).not.toHaveBeenCalled();

    // Post valid immutable comment and refresh timeline
    await user.type(
      screen.getByLabelText('Comment'),
      '   Ready for release sign-off.   '
    );
    await user.click(screen.getByRole('button', { name: 'Post Comment' }));

    await waitFor(() => {
      expect(addCommentSpy).toHaveBeenCalledWith(
        'task-55',
        'Ready for release sign-off.'
      );
    });
    expect(
      await screen.findByText('Ready for release sign-off.')
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Comment')).toHaveValue('');
  });

  it('handles history fetch errors with retry cleanly', async () => {
    let failOnce = true;
    vi.spyOn(tasksApi, 'fetchTaskHistory').mockImplementation(async () => {
      if (failOnce) {
        throw new Error('Timeline service unavailable');
      }
      return [];
    });

    const user = userEvent.setup();
    renderTaskDetailRoute();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Timeline service unavailable'
    );

    failOnce = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByText('No history entries recorded yet.')
    ).toBeInTheDocument();
  });
});
