import { PublicUser } from './auth.types';

export type HistoryAction =
  | 'created'
  | 'status_change'
  | 'field_change'
  | 'assigned'
  | 'unassigned'
  | 'comment';

export interface HistoryUserSnapshot {
  id: string;
  name: string;
  email: string;
}

export interface HistoryBlockerSnapshot {
  id: string;
  title: string;
}

export interface HistoryEntryDTO {
  id: string;
  taskId: string;
  user: PublicUser;
  action: HistoryAction;
  field: string | null;
  oldValue: unknown;
  newValue: unknown;
  comment: string | null;
  createdAt: string;
}
