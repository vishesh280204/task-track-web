# Plan

## How the Work Is Broken into Sessions

Work is split into separate backend (`/backend`, `01_api_*` branches) and frontend (`/frontend`, `01_ui_*` branches) modules. Each module follows a strict pipeline:

1. Requirement review
2. Create feature branch (`XX_api_feature` / `XX_ui_feature`)
3. Implementation
4. Automated tests & verification
5. Update README, `docs/*`, and progress tracker
6. Incremental commits and merge into `main`

## Build Order and Why

1. **Backend first (Modules 01–12), then Frontend (Modules 01–11):**
   - `01_api_setup` -> `02_api_auth` -> `03_api_projects` -> `04_api_tasks_crud` -> `05_api_task_lifecycle` -> `06_api_assignments` -> `07_api_search_filter` -> `08_api_bulk_ops` -> `09_api_dashboard` -> `10_api_history` -> `11_api_alerts` -> `12_api_seed_deploy`
   - Building and testing the API contract and server-side business rules first ensures all validation, permissions, lifecycle guards, and aggregation shapes are rock-solid before building React views on top.
2. **Frontend second (Modules 01–11):**
   - `01_ui_setup` -> `02_ui_auth` -> `03_ui_projects` -> `04_ui_tasks` -> `05_ui_assignments` -> `06_ui_search` -> `07_ui_bulk_csv` -> `08_ui_dashboard` -> `09_ui_history` -> `10_ui_alerts` -> `11_ui_polish_deploy`

## Estimated vs Actual Time

| Module / Phase | Estimated | Actual | Status | Notes |
|----------------|-----------|--------|--------|-------|
| Master Planning & Architecture | — | ~15 min | Done | Created master plan, progress tracker, `SKILL.md`, `AGENT.md` |
| `01_api_setup` | 30 min | ~15 min | Done | TS + Express scaffold, Zod env, Mongoose helper, error handler, `/api/health`, 18 tests passing |
| `02_api_auth` | 1 hr | ~15 min | Done | `User` model, bcrypt hashing, JWT access/refresh tokens, `/api/auth/*`, `authenticate` & `requireRole`, 38 tests passing |
| `03_api_projects` | 1 hr | ~10 min | Done | `Project` & `ProjectMember` models, CRUD, archive/restore, member roster & visibility, `/api/users`, 48 tests passing |
| `04_api_tasks_crud` | 1 hr | ~10 min | Done | `Task` & `TaskDependency` models, project-scoped CRUD, manager-only delete, same-project blocking deps, 57 tests passing |
| `05_api_task_lifecycle` | 1 hr | ~8 min | Done | Lifecycle state machine, `preBlockedStatus` restore, blocker-`Done` guard, `allowedTransitions`, 65 tests passing |
| `06_api_assignments` | 45 min | ~10 min | Done | `TaskAssignment` model, member-only guard, removal cascade, `/api/users/me/tasks`, 72 tests passing |
| `07_api_search_filter` | 1 hr | ~10 min | Done | MongoDB `$facet` search, multi-filter, semantic priority & nulls-last dueDate sort, pagination, 79 tests passing |
| `08_api_bulk_ops` | 1 hr | ~8 min | Done | Independent per-task bulk `status`/`assign`/`unassign`/`dueDate` (`PATCH /api/tasks/bulk`) + CSV export (`GET /api/tasks/export`), 86 tests passing |
| `09_api_dashboard` | 1 hr | ~10 min | Done | MongoDB `$facet` + `TaskAssignment` aggregations (`GET /api/dashboard`), ISO-8601 weekly completions, zero-filled project members, 90 tests passing |
| `10_api_history` | 1 hr | ~10 min | Done | Immutable `HistoryEntry` model, audit logging across all task mutations + cascades, `GET /api/tasks/:id/history`, `POST /api/tasks/:id/comments`, 95 tests passing |
| `11_api_alerts` | 45 min | ~10 min | Done | `Alert` model, atomic upsert sync (`GET /api/alerts`, `GET /api/alerts/count`), owner/assignee-scoped `PATCH /api/alerts/:id/dismiss`, due-date re-trigger, 98 tests passing |
| `12_api_seed_deploy` | 30 min | ~15 min | Done | Idempotent `src/seed.ts` (2 managers, 3 members, 5 projects, 24 tasks, history, alerts), `render.yaml`, env docs, `SUBMISSION.md` draft, 100 tests passing |
| `01_ui_setup` | 30 min | ~10 min | Done | Vite + React 18 + TS, Tailwind/shadcn tokens & primitives, Axios client, Zustand drawer store, TanStack Query, `AppLayout`, Vitest (4 tests passing) |
| `02_ui_auth` | 45 min | ~15 min | Done | `AuthContext`, token persistence + single-flight 401 refresh, `LoginPage`, `RegisterPage`, `ProtectedRoute`, Sidebar/Header sign-out, 9 tests passing |
| `03_ui_projects` | 1 hr | ~15 min | Done | `ProjectsPage` (active/archived/all tabs, search), `ProjectFormModal`, `ProjectDetailPage`, manager-only actions & member roster management, 12 tests passing |
| `04_ui_tasks` | 1.5 hr | ~15 min | Done | `ProjectTasksPanel`, `TaskFormModal` (with initial blockers), `TaskDetailPage`, server-driven `allowedTransitions` actions, same-project dependency add/remove, manager delete, 14 tests passing |
| `05_ui_assignments` | 30 min | ~10 min | Done | `TaskAssigneesCard` (project-member picker & unassign), `MyTasksPage` (`/my-tasks` with status tabs, archived toggle & inline status moves), 16 tests passing |
| `06_ui_search` | 45 min | ~10 min | Done | `TasksPage` (`/tasks`) server-side search, multi-filters (`status`, `priority`, `project`, `assignee`, `overdue`, `includeArchived`), sort, URL query sync, `Pagination`, `TaskSummaryCard`, 19 tests passing |
| `07_ui_bulk_csv` | 45 min | ~10 min | Done | Multi-select checkboxes, `BulkTaskToolbar` (`status`/`assign`/`unassign`/`dueDate`), `BulkTaskResultBanner` partial-failure summary, authenticated Blob `Export CSV` (`GET /api/tasks/export`), 22 tests passing |
| `08_ui_dashboard` | 1 hr | ~10 min | Done | `DashboardPage` (`/`) with project/archived scoping, KPI drill-down cards, status distribution, 8-week UTC completions bar chart, assignee workload cards, 24 tests passing |
| `09_ui_history` | 45 min | ~10 min | Done | `TaskHistoryCard` (`/tasks/:id`) immutable timeline (`created`, `status_change`, `field_change`, `assigned`, `unassigned`, `comment`), filter pills, comment composer, 26 tests passing |
| `10_ui_alerts` | 45 min | ~10 min | Done | Live `Sidebar`/`Header` alert count badge via `AppLayout`, `AlertsPage` (`/alerts`) active overdue feed, dismiss & cache sync, 28 tests passing |
| `11_ui_polish_deploy` | 1 hr | ~10 min | Done | `vercel.json` SPA rewrite, `AppErrorBoundary`, removed dead `ShellPages.tsx`, finalized READMEs/`docs/*`/`SUBMISSION.md`, 29 FE + 100 BE tests passing |

## What Was Cut When Running Short

- Stretch features (drag-and-drop board, cycle detection across dependency chains, time tracking, saved filter views, @-mentions, email digests, custom fields, global activity feed, keyboard shortcuts) are intentionally deferred unless all 10 required goals are finished and verified with remaining time.
