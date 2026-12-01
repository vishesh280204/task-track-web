import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosHeaders, AxiosResponse } from 'axios';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as alertsApi from '@/api/alerts';
import * as authApi from '@/api/auth';
import * as dashboardApi from '@/api/dashboard';
import * as projectsApi from '@/api/projects';
import {
  apiClient,
  fetchApiHealth,
  registerAccessTokenProvider,
  registerTokenRefreshHandler,
} from '@/api/client';
import { AppRoutes, AppRoutesProps } from '@/App';
import { clearStoredTokens, getStoredTokens, setStoredTokens } from '@/lib/authStorage';
import { PublicUser } from '@/types/auth.types';

vi.mock('@/api/client', async () => {
  const actual = await vi.importActual<typeof import('@/api/client')>(
    '@/api/client'
  );
  return {
    ...actual,
    fetchApiHealth: vi.fn().mockResolvedValue({
      status: 'ok',
      uptime: 5,
      environment: 'test',
      database: { status: 'connected' },
      timestamp: '2026-11-29T00:00:00.000Z',
    }),
  };
});

const SAMPLE_MANAGER: PublicUser = {
  id: 'u-manager-1',
  name: 'Maya Lin',
  email: 'maya.manager@tasktrack.dev',
  role: 'manager',
  createdAt: '2026-11-29T00:00:00.000Z',
  updatedAt: '2026-11-29T00:00:00.000Z',
};

const SAMPLE_MEMBER: PublicUser = {
  id: 'u-member-1',
  name: 'Alex Morgan',
  email: 'alex@tasktrack.dev',
  role: 'member',
  createdAt: '2026-11-29T00:00:00.000Z',
  updatedAt: '2026-11-29T00:00:00.000Z',
};

function renderWithAuth(
  initialEntries: string[],
  props: AppRoutesProps = {}
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        <AppRoutes {...props} />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Module 02 Frontend Authentication & Protected Routes', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearStoredTokens();
    vi.restoreAllMocks();
    vi.mocked(fetchApiHealth).mockResolvedValue({
      status: 'ok',
      uptime: 5,
      environment: 'test',
      database: { status: 'connected' },
      timestamp: '2026-11-29T00:00:00.000Z',
    });
    vi.spyOn(alertsApi, 'fetchAlertsCount').mockResolvedValue(0);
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
    registerAccessTokenProvider(null);
    registerTokenRefreshHandler(null);
  });

  it('redirects unauthenticated users from protected routes to /login and restores redirect target', async () => {
    vi.spyOn(authApi, 'loginRequest').mockResolvedValue({
      user: SAMPLE_MANAGER,
      tokens: {
        accessToken: 'jwt-access-1',
        refreshToken: 'jwt-refresh-1',
      },
    });

    const user = userEvent.setup();
    renderWithAuth(['/projects']);

    expect(
      await screen.findByRole('heading', { name: 'Sign in' })
    ).toBeInTheDocument();

    // Validate client-side checks first
    await user.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please enter a valid email address.'
    );

    // Use quick demo preset button + submit
    await user.click(screen.getByRole('button', { name: 'Fill Manager (Maya)' }));
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(
      await screen.findByRole('heading', { name: 'Projects' })
    ).toBeInTheDocument();
    expect(getStoredTokens()).toEqual({
      accessToken: 'jwt-access-1',
      refreshToken: 'jwt-refresh-1',
    });
    expect(screen.getAllByText('Maya Lin').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('manager').length).toBeGreaterThanOrEqual(1);
  });

  it('displays server errors on failed login and validates member registration flow', async () => {
    vi.spyOn(authApi, 'loginRequest').mockRejectedValue(
      new Error('Invalid email or password')
    );

    const user = userEvent.setup();
    renderWithAuth(['/login']);

    await user.type(screen.getByLabelText('Email'), 'bad@tasktrack.dev');
    await user.type(screen.getByLabelText('Password'), 'WrongPass!');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password'
    );

    // Navigate to Register page and validate rules + register
    await user.click(screen.getByRole('link', { name: 'Register' }));
    expect(
      await screen.findByRole('heading', { name: 'Create member account' })
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText('Full name'), 'Alex Morgan');
    await user.type(screen.getByLabelText('Email'), 'alex@tasktrack.dev');
    await user.type(screen.getByLabelText('Password'), 'Password123!');
    await user.type(screen.getByLabelText('Confirm password'), 'Mismatch!');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match.');

    vi.spyOn(authApi, 'registerRequest').mockResolvedValue({
      user: SAMPLE_MEMBER,
      tokens: {
        accessToken: 'member-access-jwt',
        refreshToken: 'member-refresh-jwt',
      },
    });

    await user.clear(screen.getByLabelText('Confirm password'));
    await user.type(screen.getByLabelText('Confirm password'), 'Password123!');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    expect(
      await screen.findByRole('heading', { name: 'Dashboard' })
    ).toBeInTheDocument();
    expect(getStoredTokens()?.accessToken).toBe('member-access-jwt');
  });

  it('restores persisted session via /auth/me on startup and clears session on Sign Out', async () => {
    setStoredTokens({
      accessToken: 'persisted-access',
      refreshToken: 'persisted-refresh',
    });

    const getMeSpy = vi
      .spyOn(authApi, 'fetchCurrentUser')
      .mockResolvedValue(SAMPLE_MANAGER);

    const user = userEvent.setup();
    renderWithAuth(['/']);

    expect(
      await screen.findByRole('heading', { name: 'Dashboard' })
    ).toBeInTheDocument();
    expect(getMeSpy).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Sign Out' }));

    expect(
      await screen.findByRole('heading', { name: 'Sign in' })
    ).toBeInTheDocument();
    expect(getStoredTokens()).toBeNull();
  });

  it('clears invalid stored session when /auth/me fails without refresh', async () => {
    setStoredTokens({
      accessToken: 'expired-access',
      refreshToken: 'expired-refresh',
    });

    vi.spyOn(authApi, 'fetchCurrentUser').mockRejectedValue(
      new Error('Unauthorized')
    );

    renderWithAuth(['/tasks']);

    expect(
      await screen.findByRole('heading', { name: 'Sign in' })
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(getStoredTokens()).toBeNull();
    });
  });

  it('automatically runs single-flight token refresh and retries a 401 protected response', async () => {
    let accessToken = 'stale-token';
    registerAccessTokenProvider(() => accessToken);
    const refreshMock = vi.fn(async () => {
      accessToken = 'fresh-token';
      return accessToken;
    });
    registerTokenRefreshHandler(refreshMock);

    const responseHandlers = (
      apiClient.interceptors.response as unknown as {
        handlers: Array<{
          rejected: (error: unknown) => Promise<AxiosResponse>;
        }>;
      }
    ).handlers;

    let attempts = 0;
    const originalAdapter = apiClient.defaults.adapter;
    apiClient.defaults.adapter = async (config) => {
      attempts += 1;
      return {
        data: { success: true, data: { retried: true } },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    try {
      const result = await responseHandlers[0].rejected({
        isAxiosError: true,
        response: { status: 401 },
        config: {
          url: '/projects',
          headers: new AxiosHeaders(),
        },
      });

      expect(refreshMock).toHaveBeenCalledTimes(1);
      expect(attempts).toBe(1);
      expect(result.status).toBe(200);
      expect(result.config.headers.Authorization).toBe('Bearer fresh-token');
    } finally {
      apiClient.defaults.adapter = originalAdapter;
    }
  });
});
