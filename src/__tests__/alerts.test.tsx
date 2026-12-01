import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as alertsApi from '@/api/alerts';
import { fetchApiHealth } from '@/api/client';
import { AppRoutes } from '@/App';
import { AlertDTO } from '@/types/alert.types';
import { PublicUser } from '@/types/auth.types';

vi.mock('@/api/client', async () => {
  const actual = await vi.importActual<typeof import('@/api/client')>(
    '@/api/client'
  );
  return {
    ...actual,
    fetchApiHealth: vi.fn(),
  };
});

const MEMBER_SAM: PublicUser = {
  id: 'u-mem-1',
  name: 'Sam Rivera',
  email: 'sam.member@tasktrack.dev',
  role: 'member',
  createdAt: '2026-11-29T00:00:00.000Z',
  updatedAt: '2026-11-29T00:00:00.000Z',
};

const ALERT_ONE: AlertDTO = {
  id: 'alert-1',
  taskId: 'task-101',
  task: {
    id: 'task-101',
    projectId: 'proj-1',
    project: {
      id: 'proj-1',
      key: 'FIN',
      name: 'FinTech Portal',
      archived: false,
    },
    title: 'Submit quarterly compliance checklist',
    status: 'InProgress',
    priority: 'Critical',
    dueDate: '2025-01-10T12:00:00.000Z',
  },
  userId: MEMBER_SAM.id,
  dismissed: false,
  dueDateSnapshot: '2025-01-10T12:00:00.000Z',
  createdAt: '2025-01-11T09:00:00.000Z',
};

const ALERT_TWO: AlertDTO = {
  id: 'alert-2',
  taskId: 'task-102',
  task: {
    id: 'task-102',
    projectId: 'proj-1',
    project: {
      id: 'proj-1',
      key: 'FIN',
      name: 'FinTech Portal',
      archived: false,
    },
    title: 'Rotate API staging credentials',
    status: 'InReview',
    priority: 'High',
    dueDate: '2025-02-01T12:00:00.000Z',
  },
  userId: MEMBER_SAM.id,
  dismissed: false,
  dueDateSnapshot: '2025-02-01T12:00:00.000Z',
  createdAt: '2025-02-02T09:00:00.000Z',
};

function renderAlertsRoute(initialEntry = '/alerts') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppRoutes
          initialUser={MEMBER_SAM}
          initialTokens={{
            accessToken: 'tok-access',
            refreshToken: 'tok-refresh',
          }}
        />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Module 10 Frontend Overdue Alerts & Notification Badge', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.mocked(fetchApiHealth).mockResolvedValue({
      status: 'ok',
      uptime: 10,
      environment: 'test',
      database: { status: 'connected' },
      timestamp: '2026-11-29T00:00:00.000Z',
    });
  });

  it('displays live Sidebar & Header badge count, lists overdue alerts, dismisses alerts, and re-shows alerts on refresh', async () => {
    let activeAlerts = [ALERT_ONE, ALERT_TWO];

    vi.spyOn(alertsApi, 'fetchAlertsCount').mockImplementation(
      async () => activeAlerts.length
    );
    vi.spyOn(alertsApi, 'fetchAlerts').mockImplementation(async () => ({
      alerts: activeAlerts,
      count: activeAlerts.length,
    }));
    const dismissSpy = vi
      .spyOn(alertsApi, 'dismissAlert')
      .mockImplementation(async (alertId) => {
        const target = activeAlerts.find((a) => a.id === alertId)!;
        activeAlerts = activeAlerts.filter((a) => a.id !== alertId);
        return { ...target, dismissed: true };
      });

    const user = userEvent.setup();
    renderAlertsRoute();

    expect(
      await screen.findByText('Submit quarterly compliance checklist')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Rotate API staging credentials')
    ).toBeInTheDocument();
    expect(screen.getByText('2 active alerts')).toBeInTheDocument();
    expect(screen.getByLabelText('Overdue alert count')).toHaveTextContent('2');
    expect(screen.getByLabelText('View overdue alerts')).toHaveTextContent('2');

    // Dismiss first alert -> badge count and list decrement cleanly
    const dismissButtons = screen.getAllByRole('button', { name: 'Dismiss' });
    await user.click(dismissButtons[0]);

    await waitFor(() => {
      expect(dismissSpy).toHaveBeenCalledWith('alert-1');
    });

    await waitFor(() => {
      expect(
        screen.queryByText('Submit quarterly compliance checklist')
      ).not.toBeInTheDocument();
    });
    expect(screen.getByText('1 active alert')).toBeInTheDocument();
    expect(screen.getByLabelText('Overdue alert count')).toHaveTextContent('1');

    // Dismiss remaining alert -> empty state and hidden badge
    await user.click(screen.getByRole('button', { name: 'Dismiss' }));

    expect(
      await screen.findByText("You're all caught up")
    ).toBeInTheDocument();
    expect(screen.getByText('0 active alerts')).toBeInTheDocument();
    expect(
      screen.queryByLabelText('Overdue alert count')
    ).not.toBeInTheDocument();

    // Simulate due date update re-triggering alert on server
    activeAlerts = [
      {
        ...ALERT_ONE,
        dueDateSnapshot: '2025-03-01T12:00:00.000Z',
        task: { ...ALERT_ONE.task, dueDate: '2025-03-01T12:00:00.000Z' },
      },
    ];
    await user.click(screen.getByRole('button', { name: 'Refresh' }));

    expect(
      await screen.findByText('Submit quarterly compliance checklist')
    ).toBeInTheDocument();
    expect(screen.getByText('1 active alert')).toBeInTheDocument();
  });

  it('surfaces load and dismiss errors cleanly', async () => {
    vi.spyOn(alertsApi, 'fetchAlertsCount').mockResolvedValue(1);

    let failFetch = true;
    vi.spyOn(alertsApi, 'fetchAlerts').mockImplementation(async () => {
      if (failFetch) {
        throw new Error('Alert sync offline');
      }
      return { alerts: [ALERT_ONE], count: 1 };
    });
    vi.spyOn(alertsApi, 'dismissAlert').mockRejectedValue(
      new Error('Dismiss permission denied')
    );

    const user = userEvent.setup();
    renderAlertsRoute();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Alert sync offline'
    );

    failFetch = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByText('Submit quarterly compliance checklist')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Dismiss permission denied'
    );
  });
});
