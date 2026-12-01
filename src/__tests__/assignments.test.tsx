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
import { ProjectMemberDTO } from '@/types/project.types';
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

const MEMBER_SAM: PublicUser = {
  id: 'u-mem-1',
  name: 'Sam Rivera',
  email: 'sam.member@tasktrack.dev',
  role: 'member',
  createdAt: '2026-11-29T00:00:00.000Z',
  updatedAt: '2026-11-29T00:00:00.000Z',
};

const MEMBER_ELENA: PublicUser = {
  id: 'u-mem-2',
  name: 'Elena Vance',
  email: 'elena.member@tasktrack.dev',
  role: 'member',
  createdAt: '2026-11-29T00:00:00.000Z',
  updatedAt: '2026-11-29T00:00:00.000Z',
};

const PROJECT_MEMBERS: ProjectMemberDTO[] = [
  { user: MANAGER_USER, joinedAt: '2026-11-29T00:00:00.000Z' },
  { user: MEMBER_SAM, joinedAt: '2026-11-29T00:00:00.000Z' },
  { user: MEMBER_ELENA, joinedAt: '2026-11-29T00:00:00.000Z' },
];

const ACTIVE_ASSIGNED_TASK: TaskDTO = {
  id: 'task-10',
  projectId: 'proj-1',
  project: {
    id: 'proj-1',
    key: 'FIN',
    name: 'FinTech Portal',
    archived: false,
  },
  title: 'Audit WCAG contrast',
  description: 'Review light/dark contrast tokens.',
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
  updatedAt: '2026-11-29T00:00:00.000Z',
};

const ARCHIVED_ASSIGNED_TASK: TaskDTO = {
  ...ACTIVE_ASSIGNED_TASK,
  id: 'task-20',
  projectId: 'proj-2',
  project: {
    id: 'proj-2',
    key: 'LEG',
    name: 'Legacy CRM',
    archived: true,
  },
  title: 'Archive legacy SQL export',
  status: 'Done',
  priority: 'Low',
  dueDate: null,
  allowedTransitions: ['Backlog'],
};

function renderApp(initialEntries: string[], user: PublicUser = MEMBER_SAM) {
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

describe('Module 05 Frontend Task Assignments & My Tasks', () => {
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
  });

  it('assigns and unassigns only project members on TaskDetailPage', async () => {
    let detail: TaskDetailDTO = {
      ...ACTIVE_ASSIGNED_TASK,
      assignees: [MEMBER_SAM],
      blocking: [],
    };

    vi.spyOn(tasksApi, 'fetchTaskById').mockImplementation(async () => detail);
    vi.spyOn(tasksApi, 'fetchProjectTasks').mockResolvedValue([detail]);
    vi.spyOn(tasksApi, 'fetchTaskHistory').mockResolvedValue([]);
    vi.spyOn(projectsApi, 'fetchProjectMembers').mockResolvedValue(PROJECT_MEMBERS);

    const assignSpy = vi
      .spyOn(tasksApi, 'assignTaskUser')
      .mockImplementation(async (_tid, uid) => {
        const picked = uid === MANAGER_USER.id ? MANAGER_USER : MEMBER_ELENA;
        detail = {
          ...detail,
          assignees: [...detail.assignees, picked],
        };
        return { user: picked, assignedAt: '2026-12-01T00:00:00.000Z' };
      });

    const unassignSpy = vi
      .spyOn(tasksApi, 'unassignTaskUser')
      .mockImplementation(async (_tid, uid) => {
        detail = {
          ...detail,
          assignees: detail.assignees.filter((a) => a.id !== uid),
        };
      });

    const user = userEvent.setup();
    renderApp(['/tasks/task-10'], MANAGER_USER);

    expect(
      await screen.findByRole('heading', { name: 'Audit WCAG contrast' })
    ).toBeInTheDocument();

    const assigneeSelect = await screen.findByLabelText(
      'Select project member to assign'
    );
    // Sam Rivera is already assigned so he is excluded from the Add dropdown
    expect(assigneeSelect).toHaveTextContent('Elena Vance');
    expect(assigneeSelect).not.toHaveTextContent('Sam Rivera');

    await user.selectOptions(assigneeSelect, MEMBER_ELENA.id);
    await user.click(screen.getByRole('button', { name: 'Assign' }));

    await waitFor(() => {
      expect(assignSpy).toHaveBeenCalledWith('task-10', MEMBER_ELENA.id);
    });
    expect(await screen.findByText('elena.member@tasktrack.dev')).toBeInTheDocument();

    // Unassign Sam Rivera
    await user.click(screen.getByRole('button', { name: 'Unassign Sam Rivera' }));
    await waitFor(() => {
      expect(unassignSpy).toHaveBeenCalledWith('task-10', MEMBER_SAM.id);
    });
    expect(
      screen.queryByText('sam.member@tasktrack.dev')
    ).not.toBeInTheDocument();
  });

  it('renders cross-project MyTasksPage, hides archived by default, toggles includeArchived, and filters status', async () => {
    const fetchMyTasksSpy = vi
      .spyOn(tasksApi, 'fetchMyTasks')
      .mockImplementation(async (includeArchived = false) =>
        includeArchived
          ? [ACTIVE_ASSIGNED_TASK, ARCHIVED_ASSIGNED_TASK]
          : [ACTIVE_ASSIGNED_TASK]
      );

    const user = userEvent.setup();
    renderApp(['/my-tasks'], MEMBER_SAM);

    expect(
      await screen.findByRole('link', { name: 'Audit WCAG contrast' })
    ).toBeInTheDocument();
    expect(fetchMyTasksSpy).toHaveBeenCalledWith(false);
    expect(
      screen.queryByText('Archive legacy SQL export')
    ).not.toBeInTheDocument();
    expect(screen.getByText('Overdue')).toBeInTheDocument();

    // Legal transition button is directly usable from My Tasks
    expect(
      screen.getByRole('button', { name: 'Move to In Review' })
    ).toBeInTheDocument();

    // Include archived projects
    await user.click(screen.getByLabelText('Include archived projects'));
    await waitFor(() => {
      expect(fetchMyTasksSpy).toHaveBeenCalledWith(true);
    });
    expect(
      await screen.findByText('Archive legacy SQL export')
    ).toBeInTheDocument();
    expect(screen.getByText('Archived Project')).toBeInTheDocument();

    // Filter to Done -> hides active InProgress task cleanly
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByText('Archive legacy SQL export')).toBeInTheDocument();
    expect(screen.queryByText('Audit WCAG contrast')).not.toBeInTheDocument();
  });
});
