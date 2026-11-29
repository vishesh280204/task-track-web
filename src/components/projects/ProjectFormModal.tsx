import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useState } from 'react';
import { getApiErrorMessage } from '@/api/client';
import { createProject, updateProject } from '@/api/projects';
import { fetchUsers } from '@/api/users';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { ProjectDTO } from '@/types/project.types';

const PROJECT_KEY_REGEX = /^[A-Z][A-Z0-9]{1,9}$/;

interface ProjectFormModalProps {
  open: boolean;
  onClose: () => void;
  project?: ProjectDTO | null;
  onSaved?: (project: ProjectDTO) => void;
}

export function ProjectFormModal({
  open,
  onClose,
  project,
  onSaved,
}: ProjectFormModalProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isEditing = Boolean(project);

  const [key, setKey] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => fetchUsers(),
    enabled: open,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!open) {
      return;
    }
    setKey(project?.key ?? '');
    setName(project?.name ?? '');
    setDescription(project?.description ?? '');
    setOwnerId(project?.owner.id ?? user?.id ?? '');
    setErrorMessage(null);
  }, [open, project, user?.id]);

  const mutation = useMutation({
    mutationFn: async () => {
      const normalizedKey = key.trim().toUpperCase();
      const trimmedName = name.trim();
      const trimmedDescription = description.trim();
      const payload = {
        key: normalizedKey,
        name: trimmedName,
        description: trimmedDescription,
        ...(ownerId ? { ownerId } : {}),
      };

      if (project) {
        return updateProject(project.id, payload);
      }
      return createProject(payload);
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
      void queryClient.invalidateQueries({ queryKey: ['project', saved.id] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      onSaved?.(saved);
      onClose();
    },
    onError: (err) => {
      setErrorMessage(getApiErrorMessage(err, 'Unable to save project.'));
    },
  });

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const normalizedKey = key.trim().toUpperCase();
    if (!PROJECT_KEY_REGEX.test(normalizedKey)) {
      setErrorMessage(
        'Project key must be 2–10 uppercase letters or numbers starting with a letter.'
      );
      return;
    }

    if (name.trim().length < 2) {
      setErrorMessage('Project name must be at least 2 characters.');
      return;
    }

    mutation.mutate();
  };

  // Ensure the active owner still appears in the selector before workspace users finish loading.
  const ownerOptions =
    users.length > 0
      ? users
      : [
          ...(project
            ? [{ id: project.owner.id, name: project.owner.name, email: project.owner.email, role: project.owner.role }]
            : user
              ? [{ id: user.id, name: user.name, email: user.email, role: user.role }]
              : []),
        ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? `Edit Project (${project?.key})` : 'Create Project'}
      description={
        isEditing
          ? 'Update key, name, description, or designated project owner.'
          : 'Set up a new client project workspace with a short unique key.'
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

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="project-key">Project Key</Label>
            <Input
              id="project-key"
              placeholder="e.g. FIN"
              maxLength={10}
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase())}
              className="font-mono uppercase"
              disabled={mutation.isPending}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="project-name">Project Name</Label>
            <Input
              id="project-name"
              placeholder="FinTech Portal Redesign"
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={mutation.isPending}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="project-owner">Owner</Label>
          <Select
            id="project-owner"
            value={ownerId}
            onChange={(e) => setOwnerId(e.target.value)}
            disabled={mutation.isPending}
          >
            {ownerOptions.length === 0 ? (
              <option value="">Default (current manager)</option>
            ) : (
              ownerOptions.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.name} ({candidate.role})
                </option>
              ))
            )}
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="project-description">Description</Label>
          <Textarea
            id="project-description"
            rows={3}
            maxLength={2000}
            placeholder="Scope, client goals, and delivery milestones..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={mutation.isPending}
          />
        </div>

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
                : 'Create Project'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
