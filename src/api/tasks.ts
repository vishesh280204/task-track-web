import { AxiosError } from 'axios';
import { apiClient } from '@/api/client';
import {
  parseContentDispositionFilename,
  triggerBlobDownload,
} from '@/lib/download';
import { ApiSuccessResponse } from '@/types/api.types';
import { HistoryEntryDTO } from '@/types/history.types';
import {
  BulkTaskResponse,
  BulkTasksInput,
  CreateTaskInput,
  ListTasksParams,
  PaginatedTasksResult,
  TaskAssigneeDTO,
  TaskDTO,
  TaskDependencyDTO,
  TaskDetailDTO,
  TaskStatus,
  UpdateTaskInput,
} from '@/types/task.types';

export function buildTaskQueryParams(
  params: ListTasksParams = {}
): Record<string, string> {
  const query: Record<string, string> = {};

  if (params.search?.trim()) {
    query.search = params.search.trim();
  }
  if (params.project) {
    query.project = params.project;
  }
  if (params.status && params.status.length > 0) {
    query.status = params.status.join(',');
  }
  if (params.assignee) {
    query.assignee = params.assignee;
  }
  if (params.priority && params.priority.length > 0) {
    query.priority = params.priority.join(',');
  }
  if (params.overdue) {
    query.overdue = params.overdue;
  }
  if (params.includeArchived !== undefined) {
    query.includeArchived = params.includeArchived ? 'true' : 'false';
  }
  if (params.sortBy) {
    query.sortBy = params.sortBy;
  }
  if (params.sortOrder) {
    query.sortOrder = params.sortOrder;
  }
  if (params.page !== undefined) {
    query.page = String(params.page);
  }
  if (params.limit !== undefined) {
    query.limit = String(params.limit);
  }

  return query;
}

export async function fetchTasks(
  params: ListTasksParams = {}
): Promise<PaginatedTasksResult> {
  const response = await apiClient.get<
    ApiSuccessResponse<PaginatedTasksResult>
  >('/tasks', {
    params: buildTaskQueryParams(params),
  });
  return response.data.data;
}

export async function bulkUpdateTasks(
  input: BulkTasksInput
): Promise<BulkTaskResponse> {
  const response = await apiClient.patch<ApiSuccessResponse<BulkTaskResponse>>(
    '/tasks/bulk',
    input
  );
  return response.data.data;
}

export async function exportTasksCsv(
  params: ListTasksParams = {}
): Promise<string> {
  const { page: _page, limit: _limit, ...filterParams } = params;
  try {
    const response = await apiClient.get<Blob>('/tasks/export', {
      params: buildTaskQueryParams(filterParams),
      responseType: 'blob',
    });

    const headerValue = response.headers?.['content-disposition'] as
      | string
      | undefined;
    const filename =
      parseContentDispositionFilename(headerValue) ?? 'tasks-export.csv';

    triggerBlobDownload(response.data, filename);
    return filename;
  } catch (err) {
    if (err instanceof AxiosError && err.response?.data instanceof Blob) {
      try {
        const text = await err.response.data.text();
        const parsed = JSON.parse(text) as { error?: { message?: string } };
        if (parsed.error?.message) {
          throw new Error(parsed.error.message);
        }
      } catch (parseErr) {
        if (parseErr instanceof Error && parseErr.message) {
          throw parseErr;
        }
      }
    }
    throw err;
  }
}

export async function fetchProjectTasks(projectId: string): Promise<TaskDTO[]> {
  const response = await apiClient.get<
    ApiSuccessResponse<{ tasks: TaskDTO[] }>
  >(`/projects/${projectId}/tasks`);
  return response.data.data.tasks;
}

export async function createTask(
  projectId: string,
  input: CreateTaskInput
): Promise<TaskDTO> {
  const response = await apiClient.post<ApiSuccessResponse<{ task: TaskDTO }>>(
    `/projects/${projectId}/tasks`,
    input
  );
  return response.data.data.task;
}

export async function fetchTaskById(taskId: string): Promise<TaskDetailDTO> {
  const response = await apiClient.get<
    ApiSuccessResponse<{ task: TaskDetailDTO }>
  >(`/tasks/${taskId}`);
  return response.data.data.task;
}

export async function updateTask(
  taskId: string,
  input: UpdateTaskInput
): Promise<TaskDTO> {
  const response = await apiClient.put<ApiSuccessResponse<{ task: TaskDTO }>>(
    `/tasks/${taskId}`,
    input
  );
  return response.data.data.task;
}

export async function transitionTaskStatus(
  taskId: string,
  status: TaskStatus
): Promise<TaskDTO> {
  const response = await apiClient.patch<ApiSuccessResponse<{ task: TaskDTO }>>(
    `/tasks/${taskId}/status`,
    { status }
  );
  return response.data.data.task;
}

export async function deleteTask(taskId: string): Promise<void> {
  await apiClient.delete(`/tasks/${taskId}`);
}

export async function addTaskDependency(
  taskId: string,
  blockedById: string
): Promise<TaskDependencyDTO> {
  const response = await apiClient.post<
    ApiSuccessResponse<{ dependency: TaskDependencyDTO }>
  >(`/tasks/${taskId}/dependencies`, { blockedById });
  return response.data.data.dependency;
}

export async function removeTaskDependency(
  taskId: string,
  blockerId: string
): Promise<void> {
  await apiClient.delete(`/tasks/${taskId}/dependencies/${blockerId}`);
}

export async function assignTaskUser(
  taskId: string,
  userId: string
): Promise<TaskAssigneeDTO> {
  const response = await apiClient.post<
    ApiSuccessResponse<{ assignee: TaskAssigneeDTO }>
  >(`/tasks/${taskId}/assignees`, { userId });
  return response.data.data.assignee;
}

export async function unassignTaskUser(
  taskId: string,
  userId: string
): Promise<void> {
  await apiClient.delete(`/tasks/${taskId}/assignees/${userId}`);
}

export async function fetchMyTasks(
  includeArchived = false
): Promise<TaskDTO[]> {
  const params: Record<string, string> = {};
  if (includeArchived) {
    params.includeArchived = 'true';
  }

  const response = await apiClient.get<
    ApiSuccessResponse<{ tasks: TaskDTO[] }>
  >('/users/me/tasks', { params });
  return response.data.data.tasks;
}

export async function fetchTaskHistory(
  taskId: string
): Promise<HistoryEntryDTO[]> {
  const response = await apiClient.get<
    ApiSuccessResponse<{ history: HistoryEntryDTO[] }>
  >(`/tasks/${taskId}/history`);
  return response.data.data.history;
}

export async function addTaskComment(
  taskId: string,
  comment: string
): Promise<HistoryEntryDTO> {
  const response = await apiClient.post<
    ApiSuccessResponse<{ entry: HistoryEntryDTO }>
  >(`/tasks/${taskId}/comments`, { comment });
  return response.data.data.entry;
}
