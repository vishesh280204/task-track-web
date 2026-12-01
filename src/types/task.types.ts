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

export type TaskSortField = 'dueDate' | 'priority' | 'updatedAt';

export type SortOrder = 'asc' | 'desc';

export interface ListTasksParams {
  search?: string;
  project?: string;
  status?: TaskStatus[];
  assignee?: string;
  priority?: TaskPriority[];
  overdue?: 'true' | 'false';
  includeArchived?: boolean;
  sortBy?: TaskSortField;
  sortOrder?: SortOrder;
  page?: number;
  limit?: number;
}

export interface PaginatedTasksResult {
  tasks: TaskDTO[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type BulkTaskAction = 'status' | 'assign' | 'unassign' | 'dueDate';

export type BulkTasksInput =
  | { taskIds: string[]; action: 'status'; value: TaskStatus }
  | { taskIds: string[]; action: 'assign'; value: string }
  | { taskIds: string[]; action: 'unassign'; value: string }
  | { taskIds: string[]; action: 'dueDate'; value: string | null };

export interface BulkTaskResultItem {
  taskId: string;
  success: boolean;
  error?: string;
}

export interface BulkTaskResponse {
  results: BulkTaskResultItem[];
  summary: {
    total: number;
    succeeded: number;
    failed: number;
  };
}
