import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderPlus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getApiErrorMessage } from '@/api/client';
import {
  archiveProject,
  fetchProjects,
  restoreProject,
} from '@/api/projects';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { ProjectFormModal } from '@/components/projects/ProjectFormModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import {
  ProjectDTO,
  ProjectVisibilityFilter,
} from '@/types/project.types';

const FILTER_TABS: Array<{ value: ProjectVisibilityFilter; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'archived', label: 'Archived' },
  { value: 'all', label: 'All Projects' },
];

export function ProjectsPage() {
  const { isManager } = useAuth();
  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<ProjectVisibilityFilter>('active');
  const [searchTerm, setSearchTerm] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectDTO | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const {
    data: projects = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['projects', filter],
    queryFn: () => fetchProjects(filter),
  });

  const toggleArchiveMutation = useMutation({
    mutationFn: (project: ProjectDTO) =>
      project.archived
        ? restoreProject(project.id)
        : archiveProject(project.id),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['alerts'] });
    },
    onError: (err) => {
      setActionError(getApiErrorMessage(err, 'Unable to update archive state.'));
    },
  });

  const filteredProjects = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) {
      return projects;
    }
    return projects.filter(
      (project) =>
        project.key.toLowerCase().includes(query) ||
        project.name.toLowerCase().includes(query) ||
        project.description.toLowerCase().includes(query) ||
        project.owner.name.toLowerCase().includes(query)
    );
  }, [projects, searchTerm]);

  const openCreateModal = () => {
    setEditingProject(null);
    setFormOpen(true);
  };

  const openEditModal = (project: ProjectDTO) => {
    setEditingProject(project);
    setFormOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="Projects"
        description="Manage client engagements, project keys, ownership, and team membership."
        actions={
          isManager ? (
            <Button size="sm" onClick={openCreateModal} className="gap-1.5">
              <FolderPlus className="h-4 w-4" />
              <span>New Project</span>
            </Button>
          ) : null
        }
      />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Project visibility filter"
          className="inline-flex rounded-lg border bg-card p-1 shadow-xs"
        >
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              aria-pressed={filter === tab.value}
              onClick={() => setFilter(tab.value)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                filter === tab.value
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            aria-label="Filter projects"
            placeholder="Filter by key, name, or owner..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {actionError ? (
        <div
          role="alert"
          className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
        >
          {actionError}
        </div>
      ) : null}

      {isLoading ? (
        <LoadingState label="Loading projects..." />
      ) : isError ? (
        <ErrorState
          message={getApiErrorMessage(error, 'Failed to load projects.')}
          onRetry={() => void refetch()}
        />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          title={
            searchTerm
              ? 'No matching projects'
              : filter === 'archived'
                ? 'No archived projects'
                : 'No projects yet'
          }
          description={
            searchTerm
              ? 'Try clearing or adjusting your project filter text.'
              : isManager
                ? 'Create your first client project to start organizing tasks and assigning teammates.'
                : 'Projects you belong to will appear here once a manager adds you.'
          }
          action={
            isManager && filter !== 'archived' && !searchTerm ? (
              <Button size="sm" onClick={openCreateModal}>
                Create Project
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              isManager={isManager}
              isTogglingArchive={toggleArchiveMutation.isPending}
              onEdit={openEditModal}
              onToggleArchive={(target) => toggleArchiveMutation.mutate(target)}
            />
          ))}
        </div>
      )}

      {isManager ? (
        <ProjectFormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          project={editingProject}
        />
      ) : null}
    </div>
  );
}
