import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  History,
  Pencil,
  Trash2,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getApiErrorMessage } from '@/api/client';
import { deleteTask, fetchTaskById } from '@/api/tasks';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import {
  TaskPriorityBadge,
  TaskStatusBadge,
} from '@/components/tasks/TaskBadges';
import { TaskDependenciesCard } from '@/components/tasks/TaskDependenciesCard';
import { TaskFormModal } from '@/components/tasks/TaskFormModal';
import { TaskStatusActions } from '@/components/tasks/TaskStatusActions';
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
import { formatDisplayDate, isTaskOverdue } from '@/lib/taskUtils';

export function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isManager } = useAuth();
  const queryClient = useQueryClient();

  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const {
    data: task,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['task', id],
    queryFn: () => fetchTaskById(id!),
    enabled: Boolean(id),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteTask(id!),
    onSuccess: () => {
      const targetProjectId = task?.projectId;
      if (targetProjectId) {
        void queryClient.invalidateQueries({
          queryKey: ['project-tasks', targetProjectId],
        });
      }
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['alerts'] });
      navigate(targetProjectId ? `/projects/${targetProjectId}` : '/projects', {
        replace: true,
      });
    },
    onError: (err) => {
      setDeleteError(getApiErrorMessage(err, 'Unable to delete task.'));
    },
  });

  if (isLoading) {
    return <LoadingState label="Loading task details..." />;
  }

  if (isError || !task) {
    return (
      <ErrorState
        title="Unable to load task"
        message={getApiErrorMessage(error, 'Task could not be loaded.')}
        onRetry={() => void refetch()}
      />
    );
  }

  const overdue = isTaskOverdue(task);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/projects/${task.projectId}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>
            Back to{' '}
            {task.project ? `${task.project.key} — ${task.project.name}` : 'Project'}
          </span>
        </Link>

        <Link
          to="/tasks"
          className="text-xs font-medium text-primary hover:underline"
        >
          All Tasks
        </Link>
      </div>

      {deleteError ? (
        <div
          role="alert"
          className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
        >
          {deleteError}
        </div>
      ) : null}

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-6 shadow-xs sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {task.project ? (
              <span className="rounded-md border bg-secondary px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                {task.project.key}
              </span>
            ) : null}
            <TaskStatusBadge status={task.status} />
            <TaskPriorityBadge priority={task.priority} />
            {overdue ? (
              <Badge variant="danger" className="gap-1">
                <AlertCircle className="h-3 w-3" />
                <span>Overdue</span>
              </Badge>
            ) : null}
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {task.title}
          </h1>

          <p className="max-w-3xl whitespace-pre-line text-sm text-muted-foreground">
            {task.description || 'No description provided for this task.'}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              <span>Due: {formatDisplayDate(task.dueDate)}</span>
            </span>
            {task.completedAt ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Completed: {formatDisplayDate(task.completedAt)}</span>
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setEditOpen(true)}
            className="gap-1.5"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit Task</span>
          </Button>

          {isManager ? (
            confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate()}
                >
                  Confirm Delete
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmDelete(true)}
                className="gap-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Task</span>
              </Button>
            )
          ) : null}
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Workflow &amp; Legal Transitions</CardTitle>
          <CardDescription>
            Only legal next lifecycle transitions are enabled from the server state machine.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TaskStatusActions task={task} />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <TaskDependenciesCard task={task} />

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <History className="h-4 w-4 text-primary" />
                <span>Activity Timeline &amp; Comments</span>
              </CardTitle>
              <CardDescription>
                Immutable task history and team comments will appear here in UI Module 09.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Timeline feed and comment composer will be wired in UI Module 09.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Users className="h-4 w-4 text-primary" />
                  <span>Assignees</span>
                </CardTitle>
                <Badge variant="secondary">{task.assignees.length}</Badge>
              </div>
              <CardDescription>
                Only members of this project can be assigned (interactive assignment controls in UI Module 05).
              </CardDescription>
            </CardHeader>
            <CardContent>
              {task.assignees.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No assignees yet.
                </p>
              ) : (
                <ul className="divide-y rounded-lg border">
                  {task.assignees.map((assignee) => (
                    <li
                      key={assignee.id}
                      className="flex items-center justify-between gap-2 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {assignee.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {assignee.email}
                        </p>
                      </div>
                      <Badge variant="outline" className="capitalize">
                        {assignee.role}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <TaskFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        projectId={task.projectId}
        task={task}
      />
    </div>
  );
}
