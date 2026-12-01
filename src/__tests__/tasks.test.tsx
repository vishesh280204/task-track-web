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
import { AppRoutes } from '@/App';
import { PublicUser } from '@/types/auth.types';
import { ProjectDetailDTO } from '@/types/project.types';
import { TaskDTO, TaskDetailDTO } from '@/types/task.types';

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

const MEMBER_USER: PublicUser = {
  id: 'u-mem-1',
  name: 'Sam Rivera',
  email: 'sam.member@tasktrack.dev',
  role: 'member',
  createdAt: '2026-11-29T00:00:00.000Z',
  updatedAt: '2026-11-29T00:00:00.000Z',
};

const PROJECT_SUMMARY = {
  id: 'proj-1',
  key: 'FIN',
  name: 'FinTech Portal',
  archived: false,
};

const PROJECT_DETAIL: ProjectDetailDTO = {
  ...PROJECT_SUMMARY,
  description: 'Client wealth portal.',
  owner: {
    id: MANAGER_USER.id,
    name: MANAGER_USER.name,
    email: MANAGER_USER.email,
    role: 'manager',
  },
  members: [
    { user: MANAGER_USER, joinedAt: '2026-11-29T00:00:00.000Z' },
    { user: MEMBER_USER, joinedAt: '2026-11-29T00:00:00.000Z' },
  ],
  createdAt: '2026-11-29T00:00:00.000Z',
  updatedAt: '2026-11-29T00:00:00.000Z',
};

const BACKLOG_TASK: TaskDTO = {
  id: 'task-1',
  projectId: 'proj-1',
  project: PROJECT_SUMMARY,
  title: 'Audit WCAG contrast',
  description: 'Check AA contrast on cards.',
  status: 'Backlog',
  preBlockedStatus: null,
  priority: 'Critical',
  dueDate: '2025-01-10T12:00:00.000Z', // overdue relative to current date
  completedAt: null,
  position: 0,
  allowedTransitions: ['InProgress'],
  blockedBy: [],
  assignees: [MEMBER_USER],
  createdAt: '2026-11-29T00:00:00.000Z',
  updatedAt: '2026-11-29T00:00:00.000Z',
};

const CANDIDATE_BLOCKER_TASK: TaskDTO = {
  id: 'task-2',
  projectId: 'proj-1',
  project: PROJECT_SUMMARY,
  title: 'Lock API schemas',
  description: 'Finalize response DTOs.',
  status: 'InProgress',
  preBlockedStatus: null,
  priority: 'High',
  dueDate: null,
  completedAt: null,
  position: 1,
  allowedTransitions: ['InReview', 'Blocked'],
  blockedBy: [],
  assignees: [],
  createdAt: '2026-11-29T00:00:00.000Z',
  updatedAt: '2026-11-29T00:00:00.000Z',
};

function renderTasksApp(initialEntries: string[], user: PublicUser = MANAGER_USER) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        <AppRoutes
          initialUser={user}
          initialTokens={{ accessToken: 'tok-access', refreshToken: 'tok-refresh' }}
        />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Module 04 Frontend Tasks, Lifecycle Transitions & Dependencies', () => {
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
    vi.spyOn(projectsApi, 'fetchProjectById').mockResolvedValue(PROJECT_DETAIL);
    vi.spyOn(projectsApi, 'fetchProjectMembers').mockResolvedValue(
      PROJECT_DETAIL.members
    );
    vi.spyOn(usersApi, 'fetchUsers').mockResolvedValue([MANAGER_USER, MEMBER_USER]);
    vi.spyOn(tasksApi, 'fetchTaskHistory').mockResolvedValue([]);
  });

  it('renders project tasks with legal moves only, allows members to create tasks, and restricts delete to managers', async () => {
    let tasks = [BACKLOG_TASK];
    vi.spyOn(tasksApi, 'fetchProjectTasks').mockImplementation(async () => tasks);
    const createSpy = vi
      .spyOn(tasksApi, 'createTask')
      .mockImplementation(async (_pid, input) => {
        const created: TaskDTO = {
          ...CANDIDATE_BLOCKER_TASK,
          id: 'task-new',
          title: input.title,
          description: input.description ?? '',
          status: 'Backlog',
          priority: input.priority ?? 'Medium',
          dueDate: input.dueDate ?? null,
          allowedTransitions: ['InProgress'],
          blockedBy: input.blockedByIds?.length
            ? [
                {
                  id: BACKLOG_TASK.id,
                  title: BACKLOG_TASK.title,
                  status: BACKLOG_TASK.status,
                  priority: BACKLOG_TASK.priority,
                },
              ]
            : [],
        };
        tasks = [...tasks, created];
        return created;
      });

    const user = userEvent.setup();
    renderTasksApp(['/projects/proj-1'], MEMBER_USER);

    expect(
      await screen.findByRole('link', { name: 'Audit WCAG contrast' })
    ).toBeInTheDocument();
    expect(screen.getByText('Overdue')).toBeInTheDocument();

    // Only legal Backlog transition appears (never Done / Blocked)
    expect(
      screen.getByRole('button', { name: 'Move to In Progress' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Move to Done' })
    ).not.toBeInTheDocument();

    // Regular member does NOT see task Delete button
    expect(
      screen.queryByRole('button', { name: /Delete /i })
    ).not.toBeInTheDocument();

    // Create task with blocker checkbox selected
    await user.click(screen.getByRole('button', { name: 'New Task' }));
    await user.click(screen.getByRole('button', { name: 'Create Task' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Task title must be at least 2 characters.'
    );

    await user.type(screen.getByLabelText('Task Title'), 'Ship accessible cards');
    await user.selectOptions(screen.getByLabelText('Priority'), 'High');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Create Task' }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        'proj-1',
        expect.objectContaining({
          title: 'Ship accessible cards',
          priority: 'High',
          blockedByIds: [BACKLOG_TASK.id],
        })
      );
    });
    expect(
      await screen.findByRole('link', { name: 'Ship accessible cards' })
    ).toBeInTheDocument();
  });

  it('enforces lifecycle rules, edits task fields, manages dependencies, and allows manager deletion on TaskDetailPage', async () => {
    let currentTask: TaskDetailDTO = {
      ...BACKLOG_TASK,
      status: 'InReview',
      allowedTransitions: ['Blocked'], // Done withheld because blocker is InProgress
      blockedBy: [
        {
          id: CANDIDATE_BLOCKER_TASK.id,
          title: CANDIDATE_BLOCKER_TASK.title,
          status: 'InProgress',
          priority: 'High',
        },
      ],
      blocking: [],
    };
    const extraProjectTask: TaskDTO = {
      ...CANDIDATE_BLOCKER_TASK,
      id: 'task-3',
      title: 'Configure CORS origins',
      status: 'Backlog',
      allowedTransitions: ['InProgress'],
    };

    vi.spyOn(tasksApi, 'fetchTaskById').mockImplementation(
      async () => currentTask
    );
    vi.spyOn(tasksApi, 'fetchProjectTasks').mockResolvedValue([
      currentTask,
      CANDIDATE_BLOCKER_TASK,
      extraProjectTask,
    ]);

    const transitionSpy = vi
      .spyOn(tasksApi, 'transitionTaskStatus')
      .mockImplementation(async (_id, targetStatus) => {
        currentTask = {
          ...currentTask,
          status: targetStatus,
          preBlockedStatus: targetStatus === 'Blocked' ? 'InReview' : null,
          allowedTransitions:
            targetStatus === 'Blocked'
              ? ['InReview']
              : currentTask.blockedBy.some((b) => b.status !== 'Done')
                ? ['Blocked']
                : ['Done', 'Blocked'],
        };
        return currentTask;
      });

    const addDepSpy = vi
      .spyOn(tasksApi, 'addTaskDependency')
      .mockImplementation(async (_tid, blockerId) => {
        currentTask = {
          ...currentTask,
          blockedBy: [
            ...currentTask.blockedBy,
            {
              id: blockerId,
              title: extraProjectTask.title,
              status: extraProjectTask.status,
              priority: extraProjectTask.priority,
            },
          ],
        };
        return {
          id: 'dep-new',
          taskId: currentTask.id,
          blockedBy: currentTask.blockedBy[currentTask.blockedBy.length - 1],
        };
      });

    const removeDepSpy = vi
      .spyOn(tasksApi, 'removeTaskDependency')
      .mockImplementation(async (_tid, blockerId) => {
        const remaining = currentTask.blockedBy.filter((b) => b.id !== blockerId);
        const hasOpen = remaining.some((b) => b.status !== 'Done');
        currentTask = {
          ...currentTask,
          blockedBy: remaining,
          allowedTransitions:
            currentTask.status === 'InReview' && !hasOpen
              ? ['Done', 'Blocked']
              : currentTask.allowedTransitions,
        };
      });

    const updateSpy = vi
      .spyOn(tasksApi, 'updateTask')
      .mockImplementation(async (_tid, input) => {
        currentTask = {
          ...currentTask,
          title: input.title ?? currentTask.title,
          dueDate: input.dueDate !== undefined ? input.dueDate : currentTask.dueDate,
        };
        return currentTask;
      });

    const deleteSpy = vi.spyOn(tasksApi, 'deleteTask').mockResolvedValue();

    const user = userEvent.setup();
    renderTasksApp(['/tasks/task-1'], MANAGER_USER);

    expect(
      await screen.findByRole('heading', { name: 'Audit WCAG contrast' })
    ).toBeInTheDocument();

    // Unfinished blocker explains why Move to Done is withheld
    expect(
      screen.getByText(/Complete 1 blocking task\(s\) before moving to Done/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Move to Done' })
    ).not.toBeInTheDocument();

    // Mark Blocked, then Unblock back to In Review
    await user.click(screen.getByRole('button', { name: 'Mark Blocked' }));
    await waitFor(() => {
      expect(transitionSpy).toHaveBeenCalledWith('task-1', 'Blocked');
    });
    expect(
      await screen.findByText(/Blocked from/i)
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Unblock to In Review' })
    );
    await waitFor(() => {
      expect(transitionSpy).toHaveBeenCalledWith('task-1', 'InReview');
    });

    // Add same-project dependency ("Configure CORS origins"), then remove both blockers
    const blockerSelect = await screen.findByLabelText(
      'Select same-project blocking task'
    );
    expect(blockerSelect).toHaveTextContent('Configure CORS origins');
    expect(blockerSelect).not.toHaveTextContent('Lock API schemas');

    await user.click(screen.getByRole('button', { name: 'Add Blocker' }));
    await waitFor(() => {
      expect(addDepSpy).toHaveBeenCalledWith('task-1', 'task-3');
    });

    await user.click(
      screen.getByRole('button', { name: 'Remove blocker Lock API schemas' })
    );
    await user.click(
      screen.getByRole('button', {
        name: 'Remove blocker Configure CORS origins',
      })
    );
    await waitFor(() => {
      expect(removeDepSpy).toHaveBeenCalledTimes(2);
    });

    // Now Move to Done becomes available
    expect(
      await screen.findByRole('button', { name: 'Move to Done' })
    ).toBeInTheDocument();

    // Edit Task and clear due date
    await user.click(screen.getByRole('button', { name: 'Edit Task' }));
    const titleInput = screen.getByLabelText('Task Title');
    await user.clear(titleInput);
    await user.type(titleInput, 'Audit WCAG contrast v2');
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        'task-1',
        expect.objectContaining({
          title: 'Audit WCAG contrast v2',
          dueDate: null,
        })
      );
    });

    // Manager Delete Task returns to ProjectDetailPage
    await user.click(screen.getByRole('button', { name: 'Delete Task' }));
    await user.click(screen.getByRole('button', { name: 'Confirm Delete' }));
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('task-1');
    });
    expect(
      await screen.findByRole('heading', { name: 'FinTech Portal' })
    ).toBeInTheDocument();
  });
});
