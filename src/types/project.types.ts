import { PublicUser, UserRole } from './auth.types';

export interface ProjectOwnerDTO {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface ProjectDTO {
  id: string;
  key: string;
  name: string;
  description: string;
  owner: ProjectOwnerDTO;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMemberDTO {
  user: PublicUser;
  joinedAt: string;
}

export interface ProjectDetailDTO extends ProjectDTO {
  members: ProjectMemberDTO[];
}

export type ProjectVisibilityFilter = 'active' | 'archived' | 'all';

export interface CreateProjectInput {
  key: string;
  name: string;
  description?: string;
  ownerId?: string;
}

export interface UpdateProjectInput {
  key?: string;
  name?: string;
  description?: string;
  ownerId?: string;
}
