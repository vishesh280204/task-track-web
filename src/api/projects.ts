import { apiClient } from '@/api/client';
import { ApiSuccessResponse } from '@/types/api.types';
import {
  CreateProjectInput,
  ProjectDTO,
  ProjectDetailDTO,
  ProjectMemberDTO,
  ProjectVisibilityFilter,
  UpdateProjectInput,
} from '@/types/project.types';

export async function fetchProjects(
  filter: ProjectVisibilityFilter = 'active'
): Promise<ProjectDTO[]> {
  const params: Record<string, string> = {};
  if (filter === 'archived') {
    params.archived = 'true';
  } else if (filter === 'all') {
    params.includeArchived = 'true';
  }

  const response = await apiClient.get<
    ApiSuccessResponse<{ projects: ProjectDTO[] }>
  >('/projects', { params });
  return response.data.data.projects;
}

export async function fetchProjectById(
  projectId: string
): Promise<ProjectDetailDTO> {
  const response = await apiClient.get<
    ApiSuccessResponse<{ project: ProjectDetailDTO }>
  >(`/projects/${projectId}`);
  return response.data.data.project;
}

export async function createProject(
  input: CreateProjectInput
): Promise<ProjectDTO> {
  const response = await apiClient.post<
    ApiSuccessResponse<{ project: ProjectDTO }>
  >('/projects', input);
  return response.data.data.project;
}

export async function updateProject(
  projectId: string,
  input: UpdateProjectInput
): Promise<ProjectDTO> {
  const response = await apiClient.put<
    ApiSuccessResponse<{ project: ProjectDTO }>
  >(`/projects/${projectId}`, input);
  return response.data.data.project;
}

export async function archiveProject(projectId: string): Promise<ProjectDTO> {
  const response = await apiClient.patch<
    ApiSuccessResponse<{ project: ProjectDTO }>
  >(`/projects/${projectId}/archive`);
  return response.data.data.project;
}

export async function restoreProject(projectId: string): Promise<ProjectDTO> {
  const response = await apiClient.patch<
    ApiSuccessResponse<{ project: ProjectDTO }>
  >(`/projects/${projectId}/restore`);
  return response.data.data.project;
}

export async function fetchProjectMembers(
  projectId: string
): Promise<ProjectMemberDTO[]> {
  const response = await apiClient.get<
    ApiSuccessResponse<{ members: ProjectMemberDTO[] }>
  >(`/projects/${projectId}/members`);
  return response.data.data.members;
}

export async function addProjectMember(
  projectId: string,
  userId: string
): Promise<ProjectMemberDTO> {
  const response = await apiClient.post<
    ApiSuccessResponse<{ member: ProjectMemberDTO }>
  >(`/projects/${projectId}/members`, { userId });
  return response.data.data.member;
}

export async function removeProjectMember(
  projectId: string,
  userId: string
): Promise<void> {
  await apiClient.delete(`/projects/${projectId}/members/${userId}`);
}
