export type TaskStatus = 'Backlog' | 'InProgress' | 'InReview' | 'Done' | 'Blocked';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}
