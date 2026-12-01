import { useMutation, useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useState } from 'react';
import { getApiErrorMessage } from '@/api/client';
import { createTask, updateTask } from '@/api/tasks';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  TASK_PRIORITIES,
  dateInputToIso,
  formatDateInputValue,
} from '@/lib/taskUtils';
import { TaskDTO, TaskPriority } from '@/types/task.types';

interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  task?: TaskDTO | null;
  projectTasks?: TaskDTO[];
  onSaved?: (task: TaskDTO) => void;
}

export function TaskFormModal({
  open,
  onClose,
  projectId,
  task,
  projectTasks = [],
  onSaved,
}: TaskFormModalProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(task);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [dueDate, setDueDate] = useState('');
  const [selectedBlockerIds, setSelectedBlockerIds] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    setTitle(task?.title ?? '');
    setDescription(task?.description ?? '');
    setPriority(task?.priority ?? 'Medium');
    setDueDate(formatDateInputValue(task?.dueDate ?? null));
    setSelectedBlockerIds([]);
    setErrorMessage(null);
  }, [open, task]);

  const mutation = useMutation({
    mutationFn: async () => {
      const trimmedTitle = title.trim();
      const trimmedDescription = description.trim();
      const normalizedDueDate = dateInputToIso(dueDate);

      if (task) {
        return updateTask(task.id, {
          title: trimmedTitle,
          description: trimmedDescription,
          priority,
          dueDate: normalizedDueDate,
        });
      }

      return createTask(projectId, {
        title: trimmedTitle,
        description: trimmedDescription,
        priority,
        dueDate: normalizedDueDate,
        ...(selectedBlockerIds.length > 0
          ? { blockedByIds: selectedBlockerIds }
          : {}),
      });
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({
        queryKey: ['project-tasks', projectId],
      });
      void queryClient.invalidateQueries({ queryKey: ['task', saved.id] });
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['alerts'] });
      void queryClient.invalidateQueries({
        queryKey: ['task-history', saved.id],
      });
      onSaved?.(saved);
      onClose();
    },
    onError: (err) => {
      setErrorMessage(getApiErrorMessage(err, 'Unable to save task.'));
    },
  });

  const handleToggleBlocker = (blockerId: string) => {
    setSelectedBlockerIds((prev) =>
      prev.includes(blockerId)
        ? prev.filter((id) => id !== blockerId)
        : [...prev, blockerId]
    );
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (title.trim().length < 2) {
      setErrorMessage('Task title must be at least 2 characters.');
      return;
    }

    mutation.mutate();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Task' : 'New Task'}
      description={
        isEditing
          ? 'Update title, description, priority, or due date. Status moves use lifecycle controls.'
          : 'Create a task inside this project (starts in Backlog).'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {errorMessage ? (
          <div
            role="alert"
            className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
          >
            {errorMessage}
          </div>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="task-title">Task Title</Label>
          <Input
            id="task-title"
            placeholder="e.g. Verify WCAG contrast ratios"
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={mutation.isPending}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="task-priority">Priority</Label>
            <Select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              disabled={mutation.isPending}
            >
              {TASK_PRIORITIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="task-due-date">Due Date</Label>
              {dueDate ? (
                <button
                  type="button"
                  onClick={() => setDueDate('')}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Clear
                </button>
              ) : null}
            </div>
            <Input
              id="task-due-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              disabled={mutation.isPending}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="task-description">Description</Label>
          <Textarea
            id="task-description"
            rows={3}
            maxLength={5000}
            placeholder="Acceptance criteria, context, and delivery notes..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={mutation.isPending}
          />
        </div>

        {!isEditing && projectTasks.length > 0 ? (
          <div className="space-y-2">
            <Label>Blocked By (same-project tasks)</Label>
            <div className="max-h-32 space-y-1.5 overflow-y-auto rounded-md border bg-secondary/30 p-2.5">
              {projectTasks.map((candidate) => (
                <label
                  key={candidate.id}
                  className="flex cursor-pointer items-center gap-2 text-xs text-slate-700"
                >
                  <input
                    type="checkbox"
                    checked={selectedBlockerIds.includes(candidate.id)}
                    onChange={() => handleToggleBlocker(candidate.id)}
                    className="h-3.5 w-3.5 rounded border-input text-primary"
                  />
                  <span className="truncate">{candidate.title}</span>
                  <span className="ml-auto shrink-0 text-[11px] text-muted-foreground">
                    ({candidate.status})
                  </span>
                </label>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending
              ? isEditing
                ? 'Saving...'
                : 'Creating...'
              : isEditing
                ? 'Save Changes'
                : 'Create Task'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
