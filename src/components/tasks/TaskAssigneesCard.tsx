import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserMinus, UserPlus, Users } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { getApiErrorMessage } from '@/api/client';
import { fetchProjectMembers } from '@/api/projects';
import { assignTaskUser, unassignTaskUser } from '@/api/tasks';
import { Badge } from '@/components/ui/badge';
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

interface TaskAssigneesCardProps {
  task: TaskDetailDTO;
}

export function TaskAssigneesCard({ task }: TaskAssigneesCardProps) {
  const queryClient = useQueryClient();
  const [selectedUserId, setSelectedUserId] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { data: projectMembers = [] } = useQuery({
    queryKey: ['project-members', task.projectId],
    queryFn: () => fetchProjectMembers(task.projectId),
    staleTime: 30_000,
  });

  const availableCandidates = useMemo(() => {
    const assignedIds = new Set(task.assignees.map((assignee) => assignee.id));
    return projectMembers
      .map((member) => member.user)
      .filter((memberUser) => !assignedIds.has(memberUser.id));
  }, [projectMembers, task.assignees]);

  const invalidateAssignmentQueries = () => {
    void queryClient.invalidateQueries({ queryKey: ['task', task.id] });
    void queryClient.invalidateQueries({
      queryKey: ['project-tasks', task.projectId],
    });
    void queryClient.invalidateQueries({ queryKey: ['tasks'] });
    void queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['alerts'] });
    void queryClient.invalidateQueries({
      queryKey: ['task-history', task.id],
    });
  };

  const assignMutation = useMutation({
    mutationFn: (userId: string) => assignTaskUser(task.id, userId),
    onSuccess: () => {
      setSelectedUserId('');
      setErrorMessage(null);
      invalidateAssignmentQueries();
    },
    onError: (err) => {
      setErrorMessage(getApiErrorMessage(err, 'Unable to assign user to task.'));
    },
  });

  const unassignMutation = useMutation({
    mutationFn: (userId: string) => unassignTaskUser(task.id, userId),
    onSuccess: () => {
      setErrorMessage(null);
      invalidateAssignmentQueries();
    },
    onError: (err) => {
      setErrorMessage(
        getApiErrorMessage(err, 'Unable to unassign user from task.')
      );
    },
  });

  const handleAssign = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const targetId = selectedUserId || availableCandidates[0]?.id;
    if (!targetId) {
      return;
    }
    assignMutation.mutate(targetId);
  };

  return (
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
          Only members of this project can be assigned to this task.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {errorMessage ? (
          <div
            role="alert"
            className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
          >
            {errorMessage}
          </div>
        ) : null}

        {availableCandidates.length > 0 ? (
          <form onSubmit={handleAssign} className="flex gap-2">
            <Select
              aria-label="Select project member to assign"
              value={selectedUserId || availableCandidates[0]?.id || ''}
              onChange={(e) => setSelectedUserId(e.target.value)}
              disabled={assignMutation.isPending}
            >
              {availableCandidates.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.name} ({candidate.role})
                </option>
              ))}
            </Select>
            <Button
              type="submit"
              size="sm"
              disabled={assignMutation.isPending}
              className="shrink-0 gap-1.5"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>{assignMutation.isPending ? 'Assigning...' : 'Assign'}</span>
            </Button>
          </form>
        ) : (
          <p className="rounded-md border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
            {projectMembers.length === 0
              ? 'No project members available yet.'
              : 'All project members are already assigned.'}
          </p>
        )}

        {task.assignees.length === 0 ? (
          <p className="text-sm text-muted-foreground">No assignees yet.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {task.assignees.map((assignee) => (
              <li
                key={assignee.id}
                className="flex items-center justify-between gap-2 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-medium text-slate-900">
                      {assignee.name}
                    </span>
                    <Badge variant="outline" className="capitalize">
                      {assignee.role}
                    </Badge>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {assignee.email}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Unassign ${assignee.name}`}
                  disabled={unassignMutation.isPending}
                  onClick={() => unassignMutation.mutate(assignee.id)}
                  className="shrink-0 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                >
                  <UserMinus className="h-3.5 w-3.5" />
                  <span>Unassign</span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
