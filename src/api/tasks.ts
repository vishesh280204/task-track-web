import { apiClient } from '@/api/client';
import { ApiSuccessResponse } from '@/types/api.types';
import {
  CreateTaskInput,
  TaskDTO,
  TaskDependencyDTO,
  TaskDetailDTO,
  TaskStatus,
  UpdateTaskInput,
} from '@/types/task.types';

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
