import { PublicUser } from './auth.types';
import { TaskPriority, TaskStatus } from './common.types';

export type { TaskPriority, TaskStatus };

export type PreBlockedStatus = 'InProgress' | 'InReview';

export interface TaskProjectSummary {
  id: string;
  key: string;
  name: string;
  archived: boolean;
}

export interface TaskBlockerSummary {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
}

export interface TaskDTO {
  id: string;
  projectId: string;
  project?: TaskProjectSummary;
  title: string;
  description: string;
  status: TaskStatus;
  preBlockedStatus: PreBlockedStatus | null;
  priority: TaskPriority;
  dueDate: string | null;
  completedAt: string | null;
  position: number;
  allowedTransitions: TaskStatus[];
  blockedBy: TaskBlockerSummary[];
  assignees: PublicUser[];
  createdAt: string;
  updatedAt: string;
}

export interface TaskDetailDTO extends TaskDTO {
  blocking: TaskBlockerSummary[];
}

export interface TaskDependencyDTO {
  id: string;
  taskId: string;
  blockedBy: TaskBlockerSummary;
}

export interface TaskAssigneeDTO {
  user: PublicUser;
  assignedAt: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  priority?: TaskPriority;
  dueDate?: string | null;
  blockedByIds?: string[];
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  dueDate?: string | null;
}
