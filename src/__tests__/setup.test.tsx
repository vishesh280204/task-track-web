import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders } from 'axios';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as alertsApi from '@/api/alerts';
import * as dashboardApi from '@/api/dashboard';
import * as projectsApi from '@/api/projects';
import * as tasksApi from '@/api/tasks';
import * as usersApi from '@/api/users';
import {
  apiClient,
  getApiErrorMessage,
  registerAccessTokenProvider,
} from '@/api/client';
import { AppRoutes } from '@/App';
import { AppErrorBoundary } from '@/components/common/AppErrorBoundary';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/stores/uiStore';

vi.mock('@/api/client', async () => {
  const actual = await vi.importActual<typeof import('@/api/client')>(
    '@/api/client'
  );
  return {
    ...actual,
    fetchApiHealth: vi.fn().mockResolvedValue({
      status: 'ok',
      uptime: 12,
      environment: 'test',
      database: { status: 'connected' },
      timestamp: '2026-11-29T00:00:00.000Z',
    }),
  };
});

function renderRoutes(initialEntries: string[] = ['/']) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        <AppRoutes
          initialUser={{
            id: 'user-1',
            name: 'Maya Lin',
            email: 'maya.manager@tasktrack.dev',
            role: 'manager',
            createdAt: '2026-11-29T00:00:00.000Z',
            updatedAt: '2026-11-29T00:00:00.000Z',
          }}
          initialTokens={{
            accessToken: 'test-access-token',
            refreshToken: 'test-refresh-token',
          }}
        />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Module 01 Frontend Setup & Layout Shell', () => {
  beforeEach(() => {
    useUiStore.setState({ sidebarOpen: false });
    registerAccessTokenProvider(() => null);
    vi.spyOn(alertsApi, 'fetchAlertsCount').mockResolvedValue(0);
    vi.spyOn(alertsApi, 'fetchAlerts').mockResolvedValue({ alerts: [], count: 0 });
    vi.spyOn(dashboardApi, 'fetchDashboardStats').mockResolvedValue({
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
      weeklyCompletions: [],
    });
    vi.spyOn(projectsApi, 'fetchProjects').mockResolvedValue([]);
    vi.spyOn(tasksApi, 'fetchMyTasks').mockResolvedValue([]);
    vi.spyOn(tasksApi, 'fetchTasks').mockResolvedValue({
      tasks: [],
      total: 0,
      page: 1,
      limit: 20,
      totalPages: 0,
    });
    vi.spyOn(usersApi, 'fetchUsers').mockResolvedValue([]);
  });

  it('merges Tailwind class names cleanly via cn()', () => {
    expect(cn('px-2 py-1 text-sm', 'px-4')).toBe('py-1 text-sm px-4');
  });

  it('extracts structured backend errors via getApiErrorMessage and attaches Bearer tokens', async () => {
    const error = new AxiosError(
      'Request failed',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 400,
        statusText: 'Bad Request',
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: {
          success: false,
          error: {
            code: 'INVALID_STATUS_TRANSITION',
            message: 'Cannot move directly from Backlog to Done',
          },
        },
      }
    );

    expect(getApiErrorMessage(error)).toBe(
      'Cannot move directly from Backlog to Done'
    );
    expect(getApiErrorMessage(new Error('Network offline'))).toBe('Network offline');

    registerAccessTokenProvider(() => 'demo-access-jwt');
    const requestHandlers = (
      apiClient.interceptors.request as unknown as {
        handlers: Array<{
          fulfilled: (config: { headers: Record<string, string> }) => {
            headers: Record<string, string>;
          };
        }>;
      }
    ).handlers;
    const config = requestHandlers[0].fulfilled({ headers: {} });
    expect(config.headers.Authorization).toBe('Bearer demo-access-jwt');
  });

  it('renders AppLayout navigation links, navigates across shell routes, and handles 404 routes', async () => {
    const user = userEvent.setup();
    renderRoutes(['/']);

    expect(
      screen.getByRole('heading', { name: 'Dashboard' })
    ).toBeInTheDocument();
    expect(
      await screen.findByText('API OK (connected)')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Projects' }));
    expect(
      screen.getByRole('heading', { name: 'Projects' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'All Tasks' }));
    expect(
      screen.getByRole('heading', { name: 'All Tasks' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'My Tasks' }));
    expect(
      screen.getByRole('heading', { name: 'My Assigned Tasks' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Alerts' }));
    expect(
      screen.getByRole('heading', { name: 'Overdue Alerts' })
    ).toBeInTheDocument();

    renderRoutes(['/does-not-exist']);
    expect(screen.getByText('Page not found')).toBeInTheDocument();
  });

  it('toggles mobile navigation drawer via Zustand UI store and renders common state components', async () => {
    const user = userEvent.setup();
    renderRoutes(['/']);

    expect(useUiStore.getState().sidebarOpen).toBe(false);
    await user.click(
      screen.getByRole('button', { name: 'Open navigation menu' })
    );
    expect(useUiStore.getState().sidebarOpen).toBe(true);

    await user.keyboard('{Escape}');
    expect(useUiStore.getState().sidebarOpen).toBe(false);

    const onRetry = vi.fn();
    render(
      <div>
        <LoadingState label="Fetching workspace..." />
        <EmptyState title="Nothing here" description="No tasks match yet." />
        <ErrorState message="Server unreachable" onRetry={onRetry} />
        <Button size="sm">Confirm</Button>
      </div>
    );

    expect(screen.getByRole('status')).toHaveTextContent('Fetching workspace...');
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Server unreachable');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('catches unexpected render errors via AppErrorBoundary and recovers on reset', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;

    function MaybeBrokenWidget() {
      if (shouldThrow) {
        throw new Error('Unexpected chart payload');
      }
      return <div>Recovered content</div>;
    }

    const user = userEvent.setup();
    render(
      <AppErrorBoundary>
        <MaybeBrokenWidget />
      </AppErrorBoundary>
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('alert')).toHaveTextContent('Unexpected chart payload');

    shouldThrow = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('Recovered content')).toBeInTheDocument();

    consoleSpy.mockRestore();
  });
});
