import { PublicUser } from './auth.types';
import { TaskStatus } from './common.types';

export type StatusBreakdown = Record<TaskStatus, number>;

export interface AssigneeBreakdownItem {
  user: PublicUser;
  taskCount: number;
  openTaskCount: number;
  overdueTaskCount: number;
}

export interface WeeklyCompletionPoint {
  week: string;
  weekStart: string;
  count: number;
}

export interface DashboardStatsDTO {
  openTasks: number;
  overdueTasks: number;
  dueThisWeek: number;
  completedThisWeek: number;
  byStatus: StatusBreakdown;
  byAssignee: AssigneeBreakdownItem[];
  weeklyCompletions: WeeklyCompletionPoint[];
}

export interface DashboardQueryParams {
  project?: string;
  includeArchived?: boolean;
}
