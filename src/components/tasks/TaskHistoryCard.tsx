import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRightLeft,
  History,
  MessageSquare,
  PencilLine,
  PlusCircle,
  Send,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { getApiErrorMessage } from '@/api/client';
import { addTaskComment, fetchTaskHistory } from '@/api/tasks';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { TASK_STATUS_LABELS, formatDisplayDate } from '@/lib/taskUtils';
import { cn } from '@/lib/utils';
import {
  HistoryAction,
  HistoryBlockerSnapshot,
  HistoryEntryDTO,
  HistoryUserSnapshot,
} from '@/types/history.types';
import { TaskStatus } from '@/types/task.types';

const MAX_COMMENT_LENGTH = 2000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asUserSnapshot(value: unknown): HistoryUserSnapshot | null {
  if (!isRecord(value) || typeof value.name !== 'string') {
    return null;
  }
  return {
    id: typeof value.id === 'string' ? value.id : '',
    name: value.name,
    email: typeof value.email === 'string' ? value.email : '',
  };
}

function asBlockerSnapshot(value: unknown): HistoryBlockerSnapshot | null {
  if (!isRecord(value) || typeof value.title !== 'string') {
    return null;
  }
  return {
    id: typeof value.id === 'string' ? value.id : '',
    title: value.title,
  };
}

function formatStatusName(value: unknown): string {
  if (typeof value === 'string' && value in TASK_STATUS_LABELS) {
    return TASK_STATUS_LABELS[value as TaskStatus];
  }
  return typeof value === 'string' ? value : 'Unknown';
}

function formatDueDateValue(value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return 'No due date';
  }
  if (typeof value === 'string') {
    return formatDisplayDate(value);
  }
  return String(value);
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function describeHistoryEntry(entry: HistoryEntryDTO): {
  headline: string;
  detail?: string;
} {
  switch (entry.action) {
    case 'created':
      return { headline: 'Created this task' };

    case 'status_change':
      return {
        headline: `Changed status from ${formatStatusName(
          entry.oldValue
        )} to ${formatStatusName(entry.newValue)}`,
      };

    case 'assigned': {
      const target = asUserSnapshot(entry.newValue);
      return {
        headline: target
          ? `Assigned ${target.name}`
          : 'Assigned a team member',
      };
    }

    case 'unassigned': {
      const target = asUserSnapshot(entry.oldValue);
      return {
        headline: target
          ? `Unassigned ${target.name}`
          : 'Unassigned a team member',
      };
    }

    case 'comment':
      return {
        headline: 'Commented',
        detail: entry.comment ?? '',
      };

    case 'field_change': {
      switch (entry.field) {
        case 'title':
          return {
            headline: `Renamed title from "${String(
              entry.oldValue ?? ''
            )}" to "${String(entry.newValue ?? '')}"`,
          };
        case 'priority':
          return {
            headline: `Changed priority from ${String(
              entry.oldValue ?? 'None'
            )} to ${String(entry.newValue ?? 'None')}`,
          };
        case 'dueDate':
          return {
            headline: `Changed due date from ${formatDueDateValue(
              entry.oldValue
            )} to ${formatDueDateValue(entry.newValue)}`,
          };
        case 'description':
          return {
            headline: 'Updated task description',
            detail:
              typeof entry.newValue === 'string' && entry.newValue.trim()
                ? entry.newValue
                : '(Description cleared)',
          };
        case 'blockedBy': {
          const added = asBlockerSnapshot(entry.newValue);
          if (added) {
            return { headline: `Added blocker "${added.title}"` };
          }
          const removed = asBlockerSnapshot(entry.oldValue);
          if (removed) {
            return { headline: `Removed blocker "${removed.title}"` };
          }
          return { headline: 'Updated blocking dependencies' };
        }
        default:
          return {
            headline: `Updated ${entry.field ?? 'task field'}`,
          };
      }
    }
  }
}

function getActionIcon(action: HistoryAction) {
  switch (action) {
    case 'created':
      return {
        Icon: PlusCircle,
        classes: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      };
    case 'status_change':
      return {
        Icon: ArrowRightLeft,
        classes: 'border-blue-200 bg-blue-50 text-blue-700',
      };
    case 'assigned':
      return {
        Icon: UserPlus,
        classes: 'border-indigo-200 bg-indigo-50 text-indigo-700',
      };
    case 'unassigned':
      return {
        Icon: UserMinus,
        classes: 'border-amber-200 bg-amber-50 text-amber-700',
      };
    case 'comment':
      return {
        Icon: MessageSquare,
        classes: 'border-primary/30 bg-primary/10 text-primary',
      };
    case 'field_change':
      return {
        Icon: PencilLine,
        classes: 'border-slate-200 bg-slate-100 text-slate-700',
      };
  }
}

type TimelineFilter = 'all' | 'comments' | 'changes';

interface TaskHistoryCardProps {
  taskId: string;
}

/**
 * Chronological immutable audit trail and append-only comment feed for a task.
 */
export function TaskHistoryCard({ taskId }: TaskHistoryCardProps) {
  const queryClient = useQueryClient();
  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [filter, setFilter] = useState<TimelineFilter>('all');

  const historyQuery = useQuery({
    queryKey: ['task-history', taskId],
    queryFn: () => fetchTaskHistory(taskId),
  });

  const commentMutation = useMutation({
    mutationFn: (comment: string) => addTaskComment(taskId, comment),
    onSuccess: () => {
      setCommentText('');
      setCommentError(null);
      void queryClient.invalidateQueries({
        queryKey: ['task-history', taskId],
      });
    },
    onError: (err) => {
      setCommentError(
        getApiErrorMessage(err, 'Unable to post comment to history.')
      );
    },
  });

  const entries = historyQuery.data ?? [];

  const filteredEntries = useMemo(() => {
    if (filter === 'comments') {
      return entries.filter((entry) => entry.action === 'comment');
    }
    if (filter === 'changes') {
      return entries.filter((entry) => entry.action !== 'comment');
    }
    return entries;
  }, [entries, filter]);

  const handleSubmitComment = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) {
      setCommentError('Comment cannot be empty.');
      return;
    }
    if (trimmed.length > MAX_COMMENT_LENGTH) {
      setCommentError(
        `Comment cannot exceed ${MAX_COMMENT_LENGTH} characters.`
      );
      return;
    }
    setCommentError(null);
    commentMutation.mutate(trimmed);
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <History className="h-4 w-4 text-primary" />
            <span>Activity Timeline &amp; Comments</span>
          </CardTitle>
          <CardDescription>
            Immutable chronological record of task updates and team notes.
            Entries cannot be edited or deleted.
          </CardDescription>
        </div>

        <div
          role="group"
          aria-label="Filter timeline entries"
          className="flex shrink-0 flex-wrap gap-1"
        >
          {(
            [
              { id: 'all', label: `All (${entries.length})` },
              {
                id: 'changes',
                label: `Changes (${
                  entries.filter((e) => e.action !== 'comment').length
                })`,
              },
              {
                id: 'comments',
                label: `Comments (${
                  entries.filter((e) => e.action === 'comment').length
                })`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={cn(
                'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                filter === tab.id
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'bg-card text-slate-600 hover:bg-accent hover:text-slate-900'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {historyQuery.isLoading ? (
          <LoadingState label="Loading activity timeline..." />
        ) : historyQuery.isError ? (
          <ErrorState
            message={getApiErrorMessage(
              historyQuery.error,
              'Failed to load task history.'
            )}
            onRetry={() => void historyQuery.refetch()}
          />
        ) : filteredEntries.length === 0 ? (
          <p className="rounded-lg border border-dashed bg-slate-50/70 px-4 py-6 text-center text-sm text-muted-foreground">
            {entries.length === 0
              ? 'No history entries recorded yet.'
              : `No ${filter} entries in this task timeline.`}
          </p>
        ) : (
          <ol
            aria-label="Task history timeline"
            className="relative space-y-4 before:absolute before:bottom-3 before:left-4 before:top-3 before:w-px before:bg-slate-200"
          >
            {filteredEntries.map((entry) => {
              const { Icon, classes } = getActionIcon(entry.action);
              const { headline, detail } = describeHistoryEntry(entry);

              return (
                <li key={entry.id} className="relative pl-10">
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute left-0 top-0.5 flex h-8 w-8 items-center justify-center rounded-full border shadow-xs',
                      classes
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>

                  <div className="rounded-lg border bg-card p-3 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-slate-900">
                          {entry.user.name}
                        </span>
                        <Badge variant="outline" className="text-[10px] capitalize">
                          {entry.user.role}
                        </Badge>
                      </div>
                      <time
                        dateTime={entry.createdAt}
                        className="text-muted-foreground"
                      >
                        {formatTimestamp(entry.createdAt)}
                      </time>
                    </div>

                    <p className="mt-1 text-sm text-slate-800">{headline}</p>

                    {detail ? (
                      <p
                        className={cn(
                          'mt-2 whitespace-pre-wrap rounded-md border px-3 py-2 text-sm',
                          entry.action === 'comment'
                            ? 'border-slate-200 bg-slate-50 text-slate-900'
                            : 'border-dashed border-slate-200 bg-slate-50/60 text-xs text-muted-foreground'
                        )}
                      >
                        {detail}
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <form
          onSubmit={handleSubmitComment}
          className="space-y-3 border-t pt-4"
        >
          <div className="flex items-center justify-between">
            <label
              htmlFor="task-comment-input"
              className="text-xs font-medium text-slate-700"
            >
              Add an immutable comment
            </label>
            <span className="text-[11px] text-muted-foreground">
              {commentText.length} / {MAX_COMMENT_LENGTH}
            </span>
          </div>

          <Textarea
            id="task-comment-input"
            aria-label="Comment"
            rows={3}
            placeholder="Share progress, review notes, or decisions..."
            value={commentText}
            onChange={(e) => {
              setCommentText(e.target.value);
              if (commentError) {
                setCommentError(null);
              }
            }}
          />

          {commentError ? (
            <div
              role="alert"
              className="rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs text-rose-700"
            >
              {commentError}
            </div>
          ) : null}

          <div className="flex items-center justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={commentMutation.isPending}
              className="gap-1.5"
            >
              <Send className="h-3.5 w-3.5" />
              <span>
                {commentMutation.isPending ? 'Posting...' : 'Post Comment'}
              </span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
