import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Ban, Lock, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { getApiErrorMessage } from '@/api/client';
import { transitionTaskStatus } from '@/api/tasks';
import { Button } from '@/components/ui/button';
import {
  TASK_STATUS_LABELS,
  formatTransitionActionLabel,
} from '@/lib/taskUtils';
import { TaskDTO, TaskStatus } from '@/types/task.types';

interface TaskStatusActionsProps {
  task: TaskDTO;
  compact?: boolean;
  onTransitioned?: (updated: TaskDTO) => void;
}

export function TaskStatusActions({
  task,
  compact = false,
  onTransitioned,
}: TaskStatusActionsProps) {
  const queryClient = useQueryClient();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (targetStatus: TaskStatus) =>
      transitionTaskStatus(task.id, targetStatus),
    onSuccess: (updated) => {
      setErrorMessage(null);
      void queryClient.invalidateQueries({ queryKey: ['task', updated.id] });
      void queryClient.invalidateQueries({
        queryKey: ['project-tasks', updated.projectId],
      });
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['alerts'] });
      void queryClient.invalidateQueries({
        queryKey: ['task-history', updated.id],
      });
      onTransitioned?.(updated);
    },
    onError: (err) => {
      setErrorMessage(
        getApiErrorMessage(err, 'Status transition could not be completed.')
      );
    },
  });

  const unfinishedBlockers = task.blockedBy.filter(
    (blocker) => blocker.status !== 'Done'
  );
  const doneBlockedByDependencies =
    task.status === 'InReview' && unfinishedBlockers.length > 0;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {task.allowedTransitions.map((targetStatus) => {
          const label = formatTransitionActionLabel(targetStatus, task.status);
          const isBlockMove = targetStatus === 'Blocked';
          const isReopen = task.status === 'Done' && targetStatus === 'Backlog';

          return (
            <Button
              key={targetStatus}
              type="button"
              size="sm"
              variant={
                isBlockMove
                  ? 'outline'
                  : targetStatus === 'Done'
                    ? 'default'
                    : 'outline'
              }
              disabled={mutation.isPending}
              onClick={() => mutation.mutate(targetStatus)}
              className={
                isBlockMove
                  ? 'gap-1.5 border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800'
                  : 'gap-1.5'
              }
            >
              {isBlockMove ? (
                <Ban className="h-3.5 w-3.5" />
              ) : isReopen ? (
                <RotateCcw className="h-3.5 w-3.5" />
              ) : (
                <ArrowRight className="h-3.5 w-3.5" />
              )}
              <span>{label}</span>
            </Button>
          );
        })}

        {!compact && doneBlockedByDependencies ? (
          <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs text-amber-800">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>
              Complete {unfinishedBlockers.length} blocking task(s) before moving
              to Done
            </span>
          </span>
        ) : null}
      </div>

      {!compact && task.status === 'Blocked' && task.preBlockedStatus ? (
        <p className="text-xs text-muted-foreground">
          Blocked from{' '}
          <strong className="text-slate-700">
            {TASK_STATUS_LABELS[task.preBlockedStatus]}
          </strong>
          . Unblocking returns the task directly to that stage.
        </p>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs text-rose-700"
        >
          {errorMessage}
        </div>
      ) : null}
    </div>
  );
}
