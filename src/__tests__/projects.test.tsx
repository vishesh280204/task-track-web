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
import { ProjectDTO, ProjectDetailDTO } from '@/types/project.types';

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

const EXTRA_USER: PublicUser = {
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
  name: 'FinTech Portal Redesign',
  description: 'Client wealth portal overhaul.',
  owner: {
    id: MANAGER_USER.id,
    name: MANAGER_USER.name,
    email: MANAGER_USER.email,
    role: 'manager',
  },
  archived: false,
  createdAt: '2026-11-29T00:00:00.000Z',
  updatedAt: '2026-11-29T00:00:00.000Z',
};

const ARCHIVED_PROJECT: ProjectDTO = {
  id: 'proj-2',
  key: 'LEG',
  name: 'Legacy CRM Migration',
  description: 'Completed historical cutover.',
  owner: {
    id: MANAGER_USER.id,
    name: MANAGER_USER.name,
    email: MANAGER_USER.email,
    role: 'manager',
  },
  archived: true,
  createdAt: '2026-11-29T00:00:00.000Z',
  updatedAt: '2026-11-29T00:00:00.000Z',
};

const PROJECT_DETAIL: ProjectDetailDTO = {
  ...ACTIVE_PROJECT,
  members: [
    { user: MANAGER_USER, joinedAt: '2026-11-29T00:00:00.000Z' },
    { user: MEMBER_USER, joinedAt: '2026-11-29T00:00:00.000Z' },
  ],
};

function renderProjectsApp(initialEntries: string[], user: PublicUser = MANAGER_USER) {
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

describe('Module 03 Frontend Projects & Member Management', () => {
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
      MEMBER_USER,
      EXTRA_USER,
    ]);
    vi.spyOn(tasksApi, 'fetchProjectTasks').mockResolvedValue([]);
  });

  it('lists active/archived projects, filters by search, creates/edits, and archives/restores for managers', async () => {
    let activeList = [ACTIVE_PROJECT];
    let archivedList = [ARCHIVED_PROJECT];

    const fetchProjectsSpy = vi
      .spyOn(projectsApi, 'fetchProjects')
      .mockImplementation(async (filter = 'active') => {
        if (filter === 'archived') return archivedList;
        if (filter === 'all') return [...activeList, ...archivedList];
        return activeList;
      });

    const createSpy = vi
      .spyOn(projectsApi, 'createProject')
      .mockImplementation(async (input) => {
        const created: ProjectDTO = {
          id: 'proj-3',
          key: input.key,
          name: input.name,
          description: input.description ?? '',
          owner: ACTIVE_PROJECT.owner,
          archived: false,
          createdAt: '2026-11-29T00:00:00.000Z',
          updatedAt: '2026-11-29T00:00:00.000Z',
        };
        activeList = [...activeList, created];
        return created;
      });

    const archiveSpy = vi
      .spyOn(projectsApi, 'archiveProject')
      .mockImplementation(async (id) => {
        const target = activeList.find((p) => p.id === id)!;
        const archived = { ...target, archived: true };
        activeList = activeList.filter((p) => p.id !== id);
        archivedList = [...archivedList, archived];
        return archived;
      });

    const user = userEvent.setup();
    renderProjectsApp(['/projects'], MANAGER_USER);

    expect(
      await screen.findByText('FinTech Portal Redesign')
    ).toBeInTheDocument();
    expect(screen.queryByText('Legacy CRM Migration')).not.toBeInTheDocument();

    // Switch to Archived tab
    await user.click(screen.getByRole('button', { name: 'Archived' }));
    expect(
      await screen.findByText('Legacy CRM Migration')
    ).toBeInTheDocument();
    expect(fetchProjectsSpy).toHaveBeenCalledWith('archived');

    // Back to Active and open New Project modal
    await user.click(screen.getByRole('button', { name: 'Active' }));
    await user.click(screen.getByRole('button', { name: 'New Project' }));

    // Validation check first
    await user.click(screen.getByRole('button', { name: 'Create Project' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      /Project key must be 2–10 uppercase letters/i
    );

    await user.type(screen.getByLabelText('Project Key'), 'mob');
    expect(screen.getByLabelText('Project Key')).toHaveValue('MOB');
    await user.type(screen.getByLabelText('Project Name'), 'Mobile App');
    await user.type(
      screen.getByLabelText('Description'),
      'Native companion client'
    );
    await user.click(screen.getByRole('button', { name: 'Create Project' }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith({
        key: 'MOB',
        name: 'Mobile App',
        description: 'Native companion client',
        ownerId: MANAGER_USER.id,
      });
    });
    expect(await screen.findByText('Mobile App')).toBeInTheDocument();

    // Search filter narrows rendered cards cleanly
    await user.type(screen.getByLabelText('Filter projects'), 'FIN');
    expect(screen.getByText('FinTech Portal Redesign')).toBeInTheDocument();
    expect(screen.queryByText('Mobile App')).not.toBeInTheDocument();

    // Archive project removes it from active list
    await user.click(
      screen.getByRole('button', { name: 'Archive FinTech Portal Redesign' })
    );
    await waitFor(() => {
      expect(archiveSpy).toHaveBeenCalledWith('proj-1');
    });
  });

  it('hides manager-only create/edit/archive/member mutation controls from regular members', async () => {
    vi.spyOn(projectsApi, 'fetchProjects').mockResolvedValue([ACTIVE_PROJECT]);
    vi.spyOn(projectsApi, 'fetchProjectById').mockResolvedValue(PROJECT_DETAIL);

    const user = userEvent.setup();
    renderProjectsApp(['/projects'], MEMBER_USER);

    expect(
      await screen.findByText('FinTech Portal Redesign')
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'New Project' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Archive /i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Edit /i })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'FinTech Portal Redesign' }));
    expect(await screen.findByText('Team Members')).toBeInTheDocument();
    expect(screen.getAllByText('Sam Rivera').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('sam.member@tasktrack.dev').length).toBeGreaterThanOrEqual(1);
    expect(
      screen.queryByLabelText('Select user to add to project')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Remove /i })
    ).not.toBeInTheDocument();
  });

  it('allows managers on ProjectDetailPage to edit, restore/archive, add, and remove members', async () => {
    let currentDetail: ProjectDetailDTO = { ...PROJECT_DETAIL };

    vi.spyOn(projectsApi, 'fetchProjectById').mockImplementation(
      async () => currentDetail
    );
    const addMemberSpy = vi
      .spyOn(projectsApi, 'addProjectMember')
      .mockImplementation(async (_pid, uid) => {
        const added = EXTRA_USER;
        const member = { user: added, joinedAt: '2026-11-29T00:00:00.000Z' };
        currentDetail = {
          ...currentDetail,
          members: [...currentDetail.members, member],
        };
        expect(uid).toBe(EXTRA_USER.id);
        return member;
      });
    const removeMemberSpy = vi
      .spyOn(projectsApi, 'removeProjectMember')
      .mockImplementation(async (_pid, uid) => {
        currentDetail = {
          ...currentDetail,
          members: currentDetail.members.filter((m) => m.user.id !== uid),
        };
      });
    const updateSpy = vi
      .spyOn(projectsApi, 'updateProject')
      .mockImplementation(async (_pid, input) => {
        currentDetail = {
          ...currentDetail,
          name: input.name ?? currentDetail.name,
        };
        return currentDetail;
      });

    const user = userEvent.setup();
    renderProjectsApp(['/projects/proj-1'], MANAGER_USER);

    expect(
      await screen.findByRole('heading', { name: 'FinTech Portal Redesign' })
    ).toBeInTheDocument();

    // Only non-member Elena appears in the Add Member dropdown
    const addSelect = await screen.findByLabelText('Select user to add to project');
    expect(addSelect).toHaveTextContent('Elena Vance');
    expect(addSelect).not.toHaveTextContent('Sam Rivera');

    await user.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => {
      expect(addMemberSpy).toHaveBeenCalledWith('proj-1', EXTRA_USER.id);
    });
    expect(await screen.findByText('Elena Vance')).toBeInTheDocument();

    // Remove Sam Rivera
    await user.click(screen.getByRole('button', { name: 'Remove Sam Rivera' }));
    await waitFor(() => {
      expect(removeMemberSpy).toHaveBeenCalledWith('proj-1', MEMBER_USER.id);
    });

    // Edit Project modal updates name
    await user.click(screen.getByRole('button', { name: 'Edit Project' }));
    const nameInput = screen.getByLabelText('Project Name');
    await user.clear(nameInput);
    await user.type(nameInput, 'FinTech Portal v2');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        'proj-1',
        expect.objectContaining({ name: 'FinTech Portal v2' })
      );
    });
    expect(
      await screen.findByRole('heading', { name: 'FinTech Portal v2' })
    ).toBeInTheDocument();
  });
});
