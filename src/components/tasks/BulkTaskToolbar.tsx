import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Layers, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { getApiErrorMessage } from '@/api/client';
import { bulkUpdateTasks } from '@/api/tasks';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  dateInputToIso,
} from '@/lib/taskUtils';
import { cn } from '@/lib/utils';
import { PublicUser } from '@/types/auth.types';
import {
  BulkTaskAction,
  BulkTaskResponse,
  BulkTasksInput,
  TaskDTO,
  TaskStatus,
} from '@/types/task.types';

const MAX_BULK_BATCH = 100;

export interface BulkTaskSummaryState {
  response: BulkTaskResponse;
  titlesById: Record<string, string>;
}

interface BulkTaskToolbarProps {
  selectedTasks: TaskDTO[];
  users: PublicUser[];
  onClearSelection: () => void;
  onBulkComplete: (summary: BulkTaskSummaryState) => void;
}

/**
 * Toolbar enabling status moves, user assignments/unassignments, and due-date
 * updates across up to 100 selected tasks with independent per-task feedback.
 */
export function BulkTaskToolbar({
  selectedTasks,
  users,
  onClearSelection,
  onBulkComplete,
}: BulkTaskToolbarProps) {
  const queryClient = useQueryClient();
  const [action, setAction] = useState<BulkTaskAction>('status');
  const [targetStatus, setTargetStatus] = useState<TaskStatus>('InProgress');
  const [targetUserId, setTargetUserId] = useState<string>('');
  const [dueDateInput, setDueDateInput] = useState<string>('');
  const [clearDueDate, setClearDueDate] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const effectiveUserId = targetUserId || users[0]?.id || '';

  const mutation = useMutation({
    mutationFn: (payload: BulkTasksInput) => bulkUpdateTasks(payload),
    onSuccess: (response) => {
      setValidationError(null);
      const titlesById = Object.fromEntries(
        selectedTasks.map((task) => [task.id, task.title])
      );

      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['project-tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['alerts'] });

      for (const item of response.results) {
        if (item.success) {
          void queryClient.invalidateQueries({
            queryKey: ['task', item.taskId],
          });
          void queryClient.invalidateQueries({
            queryKey: ['task-history', item.taskId],
          });
        }
      }

      onBulkComplete({ response, titlesById });
    },
    onError: (err) => {
      setValidationError(
        getApiErrorMessage(err, 'Bulk update request could not be completed.')
      );
    },
  });

  if (selectedTasks.length === 0) {
    return null;
  }

  const exceedsBatchLimit = selectedTasks.length > MAX_BULK_BATCH;

  const buildPayload = (): BulkTasksInput | null => {
    const taskIds = selectedTasks.map((task) => task.id);

    switch (action) {
      case 'status':
        return { taskIds, action: 'status', value: targetStatus };
      case 'assign':
      case 'unassign':
        if (!effectiveUserId) {
          setValidationError('Select a user before applying this action.');
          return null;
        }
        return { taskIds, action, value: effectiveUserId };
      case 'dueDate':
        if (!clearDueDate && !dueDateInput.trim()) {
          setValidationError(
            'Pick a due date or check "Clear due date" before applying.'
          );
          return null;
        }
        return {
          taskIds,
          action: 'dueDate',
          value: clearDueDate ? null : dateInputToIso(dueDateInput),
        };
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (exceedsBatchLimit) {
      setValidationError(
        `Cannot process more than ${MAX_BULK_BATCH} tasks in one batch.`
      );
      return;
    }

    const payload = buildPayload();
    if (!payload) {
      return;
    }

    setValidationError(null);
    mutation.mutate(payload);
  };

  return (
    <section
      aria-label="Bulk task actions"
      className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-4 shadow-xs"
    >
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="default" className="gap-1.5 px-2.5 py-1">
            <Layers className="h-3.5 w-3.5" />
            <span>
              {selectedTasks.length}{' '}
              {selectedTasks.length === 1 ? 'task' : 'tasks'} selected
            </span>
          </Badge>
          {exceedsBatchLimit ? (
            <span className="text-xs font-medium text-rose-700">
              Max {MAX_BULK_BATCH} tasks per batch
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="space-y-1">
            <label
              htmlFor="bulk-action-type"
              className="block text-xs font-medium text-slate-700"
            >
              Bulk action
            </label>
            <Select
              id="bulk-action-type"
              aria-label="Bulk action"
              value={action}
              onChange={(e) => {
                setAction(e.target.value as BulkTaskAction);
                setValidationError(null);
              }}
              className="w-44"
            >
              <option value="status">Change status</option>
              <option value="assign">Assign user</option>
              <option value="unassign">Unassign user</option>
              <option value="dueDate">Set due date</option>
            </Select>
          </div>

          {action === 'status' ? (
            <div className="space-y-1">
              <label
                htmlFor="bulk-target-status"
                className="block text-xs font-medium text-slate-700"
              >
                Target status
              </label>
              <Select
                id="bulk-target-status"
                aria-label="Target status"
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value as TaskStatus)}
                className="w-44"
              >
                {TASK_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {TASK_STATUS_LABELS[status]}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          {action === 'assign' || action === 'unassign' ? (
            <div className="space-y-1">
              <label
                htmlFor="bulk-target-user"
                className="block text-xs font-medium text-slate-700"
              >
                Team member
              </label>
              <Select
                id="bulk-target-user"
                aria-label="Target user"
                value={effectiveUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                disabled={users.length === 0}
                className="w-56"
              >
                {users.length === 0 ? (
                  <option value="">No users available</option>
                ) : (
                  users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name} ({user.role})
                    </option>
                  ))
                )}
              </Select>
            </div>
          ) : null}

          {action === 'dueDate' ? (
            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="bulk-target-due-date"
                  className="block text-xs font-medium text-slate-700"
                >
                  Due date
                </label>
                <Input
                  id="bulk-target-due-date"
                  type="date"
                  aria-label="Target due date"
                  value={dueDateInput}
                  disabled={clearDueDate}
                  onChange={(e) => setDueDateInput(e.target.value)}
                  className="w-40"
                />
              </div>

              <label className="inline-flex h-9 cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={clearDueDate}
                  onChange={(e) => {
                    setClearDueDate(e.target.checked);
                    setValidationError(null);
                  }}
                  className="h-4 w-4 rounded border-input text-primary"
                />
                <span>Clear due date</span>
              </label>
            </div>
          ) : null}

          <div className="flex items-center gap-2">
            <Button
              type="submit"
              size="sm"
              disabled={mutation.isPending || exceedsBatchLimit}
            >
              {mutation.isPending ? 'Applying...' : 'Apply to Selected'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClearSelection}
              disabled={mutation.isPending}
            >
              Clear selection
            </Button>
          </div>
        </div>
      </form>

      {validationError ? (
        <div
          role="alert"
          className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
        >
          {validationError}
        </div>
      ) : null}
    </section>
  );
}

interface BulkTaskResultBannerProps {
  summaryState: BulkTaskSummaryState;
  onDismiss: () => void;
}

export function BulkTaskResultBanner({
  summaryState,
  onDismiss,
}: BulkTaskResultBannerProps) {
  const { response, titlesById } = summaryState;
  const { summary, results } = response;
  const failedItems = results.filter((item) => !item.success);
  const allSucceeded = summary.failed === 0;
  const allFailed = summary.succeeded === 0 && summary.failed > 0;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'rounded-xl border p-4 text-sm',
        allSucceeded
          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
          : allFailed
            ? 'border-rose-200 bg-rose-50 text-rose-900'
            : 'border-amber-200 bg-amber-50 text-amber-950'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          {allSucceeded ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertTriangle
              className={cn(
                'mt-0.5 h-4 w-4 shrink-0',
                allFailed ? 'text-rose-600' : 'text-amber-600'
              )}
            />
          )}
          <div className="space-y-2">
            <p className="font-medium">
              {allSucceeded
                ? `${summary.succeeded} ${
                    summary.succeeded === 1 ? 'task' : 'tasks'
                  } updated.`
                : `${summary.succeeded} ${
                    summary.succeeded === 1 ? 'task' : 'tasks'
                  } updated, ${summary.failed} failed.`}
            </p>

            {failedItems.length > 0 ? (
              <ul className="space-y-1 text-xs">
                {failedItems.map((item) => (
                  <li key={item.taskId} className="leading-relaxed">
                    <span className="font-semibold">
                      {titlesById[item.taskId] ?? item.taskId}:
                    </span>{' '}
                    <span>{item.error ?? 'Action failed'}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          aria-label="Dismiss bulk result"
          onClick={onDismiss}
          className="rounded p-1 opacity-70 hover:bg-black/5 hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
