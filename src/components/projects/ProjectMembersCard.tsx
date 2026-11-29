import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserMinus, UserPlus, Users } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { getApiErrorMessage } from '@/api/client';
import { addProjectMember, removeProjectMember } from '@/api/projects';
import { fetchUsers } from '@/api/users';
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
import { useAuth } from '@/hooks/useAuth';
import { ProjectMemberDTO } from '@/types/project.types';

interface ProjectMembersCardProps {
  projectId: string;
  ownerId: string;
  members: ProjectMemberDTO[];
}

export function ProjectMembersCard({
  projectId,
  ownerId,
  members,
}: ProjectMembersCardProps) {
  const { isManager } = useAuth();
  const queryClient = useQueryClient();
  const [selectedUserId, setSelectedUserId] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { data: workspaceUsers = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => fetchUsers(),
    enabled: isManager,
    staleTime: 60_000,
  });

  const availableCandidates = useMemo(() => {
    const memberIds = new Set(members.map((m) => m.user.id));
    return workspaceUsers.filter((candidate) => !memberIds.has(candidate.id));
  }, [members, workspaceUsers]);

  const addMutation = useMutation({
    mutationFn: (userId: string) => addProjectMember(projectId, userId),
    onSuccess: () => {
      setSelectedUserId('');
      setErrorMessage(null);
      void queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => {
      setErrorMessage(getApiErrorMessage(err, 'Unable to add project member.'));
    },
  });

  const removeMutation = useMutation({
    mutationFn: (userId: string) => removeProjectMember(projectId, userId),
    onSuccess: () => {
      setErrorMessage(null);
      void queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['alerts'] });
    },
    onError: (err) => {
      setErrorMessage(
        getApiErrorMessage(err, 'Unable to remove member from project.')
      );
    },
  });

  const handleAddMember = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const targetId = selectedUserId || availableCandidates[0]?.id;
    if (!targetId) {
      return;
    }
    addMutation.mutate(targetId);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4 text-primary" />
            <span>Team Members</span>
          </CardTitle>
          <Badge variant="secondary">{members.length}</Badge>
        </div>
        <CardDescription>
          Only project members can be assigned to tasks in this project.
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

        {isManager ? (
          availableCandidates.length > 0 ? (
            <form onSubmit={handleAddMember} className="flex gap-2">
              <Select
                aria-label="Select user to add to project"
                value={selectedUserId || availableCandidates[0]?.id || ''}
                onChange={(e) => setSelectedUserId(e.target.value)}
                disabled={addMutation.isPending}
              >
                {availableCandidates.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.name} ({candidate.email})
                  </option>
                ))}
              </Select>
              <Button
                type="submit"
                size="sm"
                disabled={addMutation.isPending}
                className="shrink-0 gap-1.5"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>{addMutation.isPending ? 'Adding...' : 'Add'}</span>
              </Button>
            </form>
          ) : (
            <p className="rounded-md border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
              All workspace users are currently members of this project.
            </p>
          )
        ) : null}

        {members.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No members assigned to this project yet.
          </p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {members.map((member) => {
              const isOwner = member.user.id === ownerId;
              return (
                <li
                  key={member.user.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-sm font-medium text-slate-900">
                        {member.user.name}
                      </span>
                      <Badge
                        variant={
                          member.user.role === 'manager'
                            ? 'default'
                            : 'secondary'
                        }
                        className="capitalize"
                      >
                        {member.user.role}
                      </Badge>
                      {isOwner ? (
                        <Badge variant="outline">Owner</Badge>
                      ) : null}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {member.user.email}
                    </p>
                  </div>

                  {isManager ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove ${member.user.name}`}
                      disabled={removeMutation.isPending}
                      onClick={() => removeMutation.mutate(member.user.id)}
                      className="shrink-0 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
