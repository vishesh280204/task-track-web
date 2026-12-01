import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GitBranch, Link2, Plus, Trash2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getApiErrorMessage } from '@/api/client';
import {
  addTaskDependency,
  fetchProjectTasks,
  removeTaskDependency,
} from '@/api/tasks';
import { TaskPriorityBadge, TaskStatusBadge } from '@/components/tasks/TaskBadges';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { TaskDetailDTO } from '@/types/task.types';

interface TaskDependenciesCardProps {
  task: TaskDetailDTO;
}

export function TaskDependenciesCard({ task }: TaskDependenciesCardProps) {
  const queryClient = useQueryClient();
  const [selectedBlockerId, setSelectedBlockerId] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { data: projectTasks = [] } = useQuery({
    queryKey: ['project-tasks', task.projectId],
    queryFn: () => fetchProjectTasks(task.projectId),
    staleTime: 30_000,
  });

  const availableCandidates = useMemo(() => {
    const existingIds = new Set(task.blockedBy.map((b) => b.id));
    existingIds.add(task.id);
    return projectTasks.filter((candidate) => !existingIds.has(candidate.id));
  }, [projectTasks, task.blockedBy, task.id]);

  const addMutation = useMutation({
    mutationFn: (blockerId: string) => addTaskDependency(task.id, blockerId),
    onSuccess: () => {
      setSelectedBlockerId('');
      setErrorMessage(null);
      void queryClient.invalidateQueries({ queryKey: ['task', task.id] });
      void queryClient.invalidateQueries({
        queryKey: ['project-tasks', task.projectId],
      });
      void queryClient.invalidateQueries({
        queryKey: ['task-history', task.id],
      });
    },
    onError: (err) => {
      setErrorMessage(
        getApiErrorMessage(err, 'Unable to add blocking dependency.')
      );
    },
  });

  const removeMutation = useMutation({
    mutationFn: (blockerId: string) => removeTaskDependency(task.id, blockerId),
    onSuccess: () => {
      setErrorMessage(null);
      void queryClient.invalidateQueries({ queryKey: ['task', task.id] });
      void queryClient.invalidateQueries({
        queryKey: ['project-tasks', task.projectId],
      });
      void queryClient.invalidateQueries({
        queryKey: ['task-history', task.id],
      });
    },
    onError: (err) => {
      setErrorMessage(
        getApiErrorMessage(err, 'Unable to remove blocking dependency.')
      );
    },
  });

  const handleAddBlocker = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const targetId = selectedBlockerId || availableCandidates[0]?.id;
    if (!targetId) {
      return;
    }
    addMutation.mutate(targetId);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <GitBranch className="h-4 w-4 text-primary" />
          <span>Dependencies</span>
        </CardTitle>
        <CardDescription>
          Same-project tasks that must reach Done before this task can finish.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {errorMessage ? (
          <div
            role="alert"
            className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
          >
            {errorMessage}
          </div>
        ) : null}

        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Blocked By ({task.blockedBy.length})
          </h4>

          {task.blockedBy.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No blocking tasks linked.
            </p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {task.blockedBy.map((blocker) => (
                <li
                  key={blocker.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <Link
                      to={`/tasks/${blocker.id}`}
                      className="block truncate text-sm font-medium text-slate-900 hover:text-primary hover:underline"
                    >
                      {blocker.title}
                    </Link>
                    <div className="flex items-center gap-1.5">
                      <TaskStatusBadge status={blocker.status} />
                      <TaskPriorityBadge priority={blocker.priority} />
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove blocker ${blocker.title}`}
                    disabled={removeMutation.isPending}
                    onClick={() => removeMutation.mutate(blocker.id)}
                    className="shrink-0 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </Button>
                </li>
              ))}
            </ul>
          )}

          {availableCandidates.length > 0 ? (
            <form onSubmit={handleAddBlocker} className="flex gap-2 pt-1">
              <Select
                aria-label="Select same-project blocking task"
                value={selectedBlockerId || availableCandidates[0]?.id || ''}
                onChange={(e) => setSelectedBlockerId(e.target.value)}
                disabled={addMutation.isPending}
              >
                {availableCandidates.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.title} ({candidate.status})
                  </option>
                ))}
              </Select>
              <Button
                type="submit"
                size="sm"
                variant="outline"
                disabled={addMutation.isPending}
                className="shrink-0 gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{addMutation.isPending ? 'Adding...' : 'Add Blocker'}</span>
              </Button>
            </form>
          ) : (
            <p className="text-xs text-muted-foreground">
              No additional same-project tasks available to link as blockers.
            </p>
          )}
        </div>

        {task.blocking.length > 0 ? (
          <div className="space-y-2 border-t pt-4">
            <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Link2 className="h-3.5 w-3.5" />
              <span>Blocks Downstream ({task.blocking.length})</span>
            </h4>
            <ul className="divide-y rounded-lg border">
              {task.blocking.map((blocked) => (
                <li
                  key={blocked.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                >
                  <Link
                    to={`/tasks/${blocked.id}`}
                    className="truncate text-sm font-medium text-slate-900 hover:text-primary hover:underline"
                  >
                    {blocked.title}
                  </Link>
                  <TaskStatusBadge status={blocked.status} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
