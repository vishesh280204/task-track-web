import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Calendar,
  ListTodo,
  Lock,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getApiErrorMessage } from '@/api/client';
import { deleteTask, fetchProjectTasks } from '@/api/tasks';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import {
  TaskPriorityBadge,
  TaskStatusBadge,
} from '@/components/tasks/TaskBadges';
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
import {
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  formatDisplayDate,
  isTaskOverdue,
} from '@/lib/taskUtils';
import { cn } from '@/lib/utils';
import { TaskDTO, TaskStatus } from '@/types/task.types';

interface ProjectTasksPanelProps {
  projectId: string;
  projectKey: string;
}

export function ProjectTasksPanel({
  projectId,
  projectKey,
}: ProjectTasksPanelProps) {
  const { isManager } = useAuth();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<'All' | TaskStatus>('All');
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskDTO | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const {
    data: tasks = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['project-tasks', projectId],
    queryFn: () => fetchProjectTasks(projectId),
  });

  const deleteMutation = useMutation({
    mutationFn: (taskId: string) => deleteTask(taskId),
    onSuccess: () => {
      setConfirmDeleteId(null);
      setActionError(null);
      void queryClient.invalidateQueries({
        queryKey: ['project-tasks', projectId],
      });
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['alerts'] });
    },
    onError: (err) => {
      setActionError(getApiErrorMessage(err, 'Unable to delete task.'));
    },
  });

  const filteredTasks = useMemo(() => {
    if (statusFilter === 'All') {
      return tasks;
    }
    return tasks.filter((task) => task.status === statusFilter);
  }, [statusFilter, tasks]);

  const openCreateModal = () => {
    setEditingTask(null);
    setFormOpen(true);
  };

  const openEditModal = (task: TaskDTO) => {
    setEditingTask(task);
    setFormOpen(true);
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <ListTodo className="h-4 w-4 text-primary" />
            <span>Project Tasks</span>
            <Badge variant="secondary">{tasks.length}</Badge>
          </CardTitle>
          <CardDescription>
            Manage deliverables, dependencies, and legal status moves inside{' '}
            {projectKey}.
          </CardDescription>
        </div>

        <Button
          size="sm"
          onClick={openCreateModal}
          className="shrink-0 gap-1.5"
        >
          <Plus className="h-4 w-4" />
          <span>New Task</span>
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        <div
          role="group"
          aria-label="Filter tasks by status"
          className="flex flex-wrap gap-1.5"
        >
          {(['All', ...TASK_STATUSES] as const).map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={statusFilter === status}
              onClick={() => setStatusFilter(status)}
              className={cn(
                'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                statusFilter === status
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'bg-card text-slate-600 hover:text-slate-900'
              )}
            >
              {status === 'All' ? 'All' : TASK_STATUS_LABELS[status]}
            </button>
          ))}
        </div>

        {actionError ? (
          <div
            role="alert"
            className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
          >
            {actionError}
          </div>
        ) : null}

        {isLoading ? (
          <LoadingState label="Loading project tasks..." />
        ) : isError ? (
          <ErrorState
            message={getApiErrorMessage(error, 'Failed to load project tasks.')}
            onRetry={() => void refetch()}
          />
        ) : filteredTasks.length === 0 ? (
          <EmptyState
            title={
              statusFilter === 'All'
                ? 'No tasks in this project yet'
                : `No ${TASK_STATUS_LABELS[statusFilter]} tasks`
            }
            description={
              statusFilter === 'All'
                ? 'Create the first task to start tracking priorities, blockers, and progress.'
                : 'Try switching status filters to view other tasks.'
            }
            action={
              statusFilter === 'All' ? (
                <Button size="sm" onClick={openCreateModal}>
                  Create Task
                </Button>
              ) : null
            }
          />
        ) : (
          <ul className="space-y-3">
            {filteredTasks.map((task) => {
              const overdue = isTaskOverdue(task);
              const unfinishedBlockers = task.blockedBy.filter(
                (b) => b.status !== 'Done'
              ).length;

              return (
                <li
                  key={task.id}
                  className="rounded-xl border bg-card p-4 shadow-xs transition-shadow hover:shadow-sm"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <TaskStatusBadge status={task.status} />
                        <TaskPriorityBadge priority={task.priority} />
                        {overdue ? (
                          <Badge variant="danger" className="gap-1">
                            <AlertCircle className="h-3 w-3" />
                            <span>Overdue</span>
                          </Badge>
                        ) : null}
                      </div>

                      <Link
                        to={`/tasks/${task.id}`}
                        className="block text-base font-semibold text-slate-900 hover:text-primary hover:underline"
                      >
                        {task.title}
                      </Link>

                      {task.description ? (
                        <p className="line-clamp-2 text-sm text-muted-foreground">
                          {task.description}
                        </p>
                      ) : null}

                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>{formatDisplayDate(task.dueDate)}</span>
                        </span>
                        {task.blockedBy.length > 0 ? (
                          <span className="inline-flex items-center gap-1">
                            <Lock className="h-3.5 w-3.5" />
                            <span>
                              Blocked by {task.blockedBy.length}
                              {unfinishedBlockers > 0
                                ? ` (${unfinishedBlockers} open)`
                                : ' (all done)'}
                            </span>
                          </span>
                        ) : null}
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          <span>
                            {task.assignees.length > 0
                              ? task.assignees.map((a) => a.name).join(', ')
                              : 'Unassigned'}
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Edit ${task.title}`}
                        onClick={() => openEditModal(task)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </Button>

                      {isManager ? (
                        confirmDeleteId === task.id ? (
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              disabled={deleteMutation.isPending}
                              onClick={() => deleteMutation.mutate(task.id)}
                            >
                              Confirm Delete
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label={`Delete ${task.title}`}
                            onClick={() => setConfirmDeleteId(task.id)}
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </Button>
                        )
                      ) : null}
                    </div>
                  </div>

                  {task.allowedTransitions.length > 0 ? (
                    <div className="mt-3 border-t pt-3">
                      <TaskStatusActions task={task} compact />
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>

      <TaskFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        projectId={projectId}
        task={editingTask}
        projectTasks={tasks}
      />
    </Card>
  );
}
