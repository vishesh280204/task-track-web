import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as alertsApi from '@/api/alerts';
import * as dashboardApi from '@/api/dashboard';
import * as projectsApi from '@/api/projects';
import { fetchApiHealth } from '@/api/client';
import { AppRoutes } from '@/App';
import { PublicUser } from '@/types/auth.types';
import { DashboardStatsDTO } from '@/types/dashboard.types';
import { ProjectDTO } from '@/types/project.types';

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

const MEMBER_IDLE: PublicUser = {
  id: 'u-mem-2',
  name: 'Elena Vance',
  email: 'elena.member@tasktrack.dev',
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

const FULL_DASHBOARD_STATS: DashboardStatsDTO = {
  openTasks: 9,
  overdueTasks: 2,
  dueThisWeek: 4,
  completedThisWeek: 3,
  byStatus: {
    Backlog: 3,
    InProgress: 3,
    InReview: 2,
    Done: 5,
    Blocked: 1,
  },
  byAssignee: [
    {
      user: MEMBER_SAM,
      taskCount: 8,
      openTaskCount: 5,
      overdueTaskCount: 2,
    },
    {
      user: MEMBER_IDLE,
      taskCount: 0,
      openTaskCount: 0,
      overdueTaskCount: 0,
    },
  ],
  weeklyCompletions: [
    { week: '2026-W42', weekStart: '2026-10-12T00:00:00.000Z', count: 0 },
    { week: '2026-W43', weekStart: '2026-10-19T00:00:00.000Z', count: 1 },
    { week: '2026-W44', weekStart: '2026-10-26T00:00:00.000Z', count: 0 },
    { week: '2026-W45', weekStart: '2026-11-02T00:00:00.000Z', count: 2 },
    { week: '2026-W46', weekStart: '2026-11-09T00:00:00.000Z', count: 1 },
    { week: '2026-W47', weekStart: '2026-11-16T00:00:00.000Z', count: 3 },
    { week: '2026-W48', weekStart: '2026-11-23T00:00:00.000Z', count: 2 },
    { week: '2026-W49', weekStart: '2026-11-30T00:00:00.000Z', count: 3 },
  ],
};

function renderDashboard(initialEntry = '/') {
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

describe('Module 08 Frontend Dashboard & Charts', () => {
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

  it('renders KPI cards, status distribution, 8-week trend, assignee workload, and drill-down filters', async () => {
    const fetchProjectsSpy = vi
      .spyOn(projectsApi, 'fetchProjects')
      .mockImplementation(async (filter = 'active') =>
        filter === 'all' ? [ACTIVE_PROJECT, ARCHIVED_PROJECT] : [ACTIVE_PROJECT]
      );

    const fetchDashboardSpy = vi
      .spyOn(dashboardApi, 'fetchDashboardStats')
      .mockResolvedValue(FULL_DASHBOARD_STATS);

    const user = userEvent.setup();
    renderDashboard();

    expect(
      await screen.findByText('Distribution across 14 tasks')
    ).toBeInTheDocument();

    // KPI metrics and deep-link destinations
    const overdueCardLink = screen
      .getByText('Overdue Tasks')
      .closest('a') as HTMLAnchorElement;
    expect(overdueCardLink).toHaveAttribute('href', '/tasks?overdue=true');
    expect(screen.getByText('Open Tasks')).toBeInTheDocument();
    expect(screen.getByText('Due This Week')).toBeInTheDocument();
    expect(screen.getByText('Completed This Week')).toBeInTheDocument();

    // Weekly trend and zero-filled team members
    expect(screen.getByText('12 total (8 wks)')).toBeInTheDocument();
    expect(screen.getByText('W49')).toBeInTheDocument();
    expect(screen.getByText('Sam Rivera')).toBeInTheDocument();
    expect(screen.getByText('2 overdue')).toBeInTheDocument();
    expect(screen.getByText('Elena Vance')).toBeInTheDocument();

    // Project scope + archived toggle behavior
    await user.selectOptions(
      screen.getByLabelText('Filter dashboard by project'),
      'proj-1'
    );
    await waitFor(() => {
      expect(fetchDashboardSpy).toHaveBeenLastCalledWith({
        project: 'proj-1',
        includeArchived: false,
      });
    });

    await user.click(screen.getByLabelText('Include archived projects'));
    await waitFor(() => {
      expect(fetchProjectsSpy).toHaveBeenCalledWith('all');
      expect(fetchDashboardSpy).toHaveBeenLastCalledWith({
        project: 'proj-1',
        includeArchived: true,
      });
    });

    // Selecting archived project and then unchecking resets project back to ''
    await user.selectOptions(
      screen.getByLabelText('Filter dashboard by project'),
      'proj-2'
    );
    await user.click(screen.getByLabelText('Include archived projects'));

    await waitFor(() => {
      expect(fetchDashboardSpy).toHaveBeenLastCalledWith({
        project: undefined,
        includeArchived: false,
      });
    });
  });

  it('handles zero-data empty state and dashboard error retry cleanly', async () => {
    vi.spyOn(projectsApi, 'fetchProjects').mockResolvedValue([]);

    let failOnce = true;
    vi.spyOn(dashboardApi, 'fetchDashboardStats').mockImplementation(
      async () => {
        if (failOnce) {
          throw new Error('Metrics query timed out');
        }
        return {
          openTasks: 0,
          overdueTasks: 0,
          dueThisWeek: 0,
          completedThisWeek: 0,
          byStatus: {
            Backlog: 0,
            InProgress: 0,
            InReview: 0,
            Done: 0,
            Blocked: 0,
          },
          byAssignee: [],
          weeklyCompletions: [
            { week: '2026-W49', weekStart: '2026-11-30T00:00:00.000Z', count: 0 },
          ],
        };
      }
    );

    const user = userEvent.setup();
    renderDashboard();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Metrics query timed out'
    );

    failOnce = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByText('No tasks indexed in the selected scope yet')
    ).toBeInTheDocument();
    expect(
      screen.getByText('No project members found in the selected scope yet.')
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'No completed tasks recorded in the last 8 weeks for this scope.'
      )
    ).toBeInTheDocument();
  });
});
