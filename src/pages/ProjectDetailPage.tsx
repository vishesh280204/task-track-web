import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ListTodo,
  Pencil,
  User,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getApiErrorMessage } from '@/api/client';
import {
  archiveProject,
  fetchProjectById,
  restoreProject,
} from '@/api/projects';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { ProjectFormModal } from '@/components/projects/ProjectFormModal';
import { ProjectMembersCard } from '@/components/projects/ProjectMembersCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isManager } = useAuth();
  const queryClient = useQueryClient();

  const [editOpen, setEditOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const {
    data: project,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['project', id],
    queryFn: () => fetchProjectById(id!),
    enabled: Boolean(id),
  });

  const toggleArchiveMutation = useMutation({
    mutationFn: () => {
      if (!project) {
        return Promise.reject(new Error('Project not loaded'));
      }
      return project.archived
        ? restoreProject(project.id)
        : archiveProject(project.id);
    },
    onSuccess: (updated) => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['project', updated.id] });
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['alerts'] });
    },
    onError: (err) => {
      setActionError(
        getApiErrorMessage(err, 'Unable to change project archive status.')
      );
    },
  });

  if (isLoading) {
    return <LoadingState label="Loading project details..." />;
  }

  if (isError || !project) {
    return (
      <ErrorState
        title="Unable to load project"
        message={getApiErrorMessage(error, 'Project could not be loaded.')}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Projects</span>
        </Link>
      </div>

      {project.archived ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>
            This project is archived and hidden from default active workspace
            views.
          </span>
          {isManager ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => toggleArchiveMutation.mutate()}
              disabled={toggleArchiveMutation.isPending}
              className="border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
            >
              <ArchiveRestore className="h-3.5 w-3.5" />
              <span>Restore Project</span>
            </Button>
          ) : null}
        </div>
      ) : null}

      {actionError ? (
        <div
          role="alert"
          className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
        >
          {actionError}
        </div>
      ) : null}

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-6 shadow-xs sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border bg-secondary px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
              {project.key}
            </span>
            <Badge variant={project.archived ? 'warning' : 'success'}>
              {project.archived ? 'Archived' : 'Active'}
            </Badge>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {project.name}
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            {project.description || 'No project description provided.'}
          </p>
          <div className="flex items-center gap-1.5 pt-1 text-xs text-muted-foreground">
            <User className="h-3.5 w-3.5" />
            <span>
              Owner: <strong className="text-slate-700">{project.owner.name}</strong> ({project.owner.email})
            </span>
          </div>
        </div>

        {isManager ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditOpen(true)}
              className="gap-1.5"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit Project</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={toggleArchiveMutation.isPending}
              onClick={() => toggleArchiveMutation.mutate()}
              className="gap-1.5"
            >
              {project.archived ? (
                <>
                  <ArchiveRestore className="h-3.5 w-3.5" />
                  <span>Restore</span>
                </>
              ) : (
                <>
                  <Archive className="h-3.5 w-3.5" />
                  <span>Archive</span>
                </>
              )}
            </Button>
          </div>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ListTodo className="h-4 w-4 text-primary" />
                <span>Project Tasks</span>
              </CardTitle>
              <CardDescription>
                Tasks, blocking dependencies, and lifecycle state transitions for{' '}
                {project.key}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <EmptyState
                title="Project tasks view coming in UI Module 04"
                description="Creating, editing, deleting, dependency linking, and moving task statuses inside this project will be enabled next in Module 04."
                action={
                  <Link to="/tasks">
                    <Button variant="outline" size="sm">
                      Go to All Tasks
                    </Button>
                  </Link>
                }
              />
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-1">
          <ProjectMembersCard
            projectId={project.id}
            ownerId={project.owner.id}
            members={project.members}
          />
        </div>
      </div>

      {isManager ? (
        <ProjectFormModal
          open={editOpen}
          onClose={() => setEditOpen(false)}
          project={project}
        />
      ) : null}
    </div>
  );
}
