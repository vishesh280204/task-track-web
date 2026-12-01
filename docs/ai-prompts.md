# AI Prompts

Chronological log of prompts used, outputs produced, and corrections/adjustments made during development.

## 1. Master Project Planning & Repository Breakdown

### Prompt
Requested a full breakdown plan for a MERN Project & Task Tracking assignment across separate `/frontend` and `/backend` repositories using incremental numbered branches (`01_api_feature`, `01_ui_feature`), including app architecture, MongoDB schema, module-by-module implementation plans, a progress tracker, and `SKILL.md` / `AGENT.md` helper files.

### What you got
- Complete master plan (`project-plan.md`) covering tech stack, architecture diagram, 8-collection MongoDB ER diagram and indexes, 12 backend modules, 11 frontend modules, pipeline, scope cuts, and risk register.
- Progress tracker (`progress.md`) with goal coverage matrix and session log.
- `SKILL.md` and `AGENT.md` configuration files in workspace root.

### What you corrected
- Confirmed `/backend` already existed as an initialized Git repo (`task-track-api`) on `main` with a `README.md`, and aligned Module 01 branching (`01_api_setup`) onto the existing repository rather than re-initializing.

## 2. Module 01 Backend — `01_api_setup`

### Prompt
`Start Module 01 Backend`

### What you got
- Created branch `01_api_setup` from `main` in `/backend`.
- Scaffolded `package.json`, `tsconfig.json`, `tsconfig.build.json`, `jest.config.js`, `.gitignore`, and `.env.example`.
- Implemented `src/config/env.ts` (Zod env validation), `src/config/db.ts` (Mongoose connection pooling & status helper), `src/utils/AppError.ts`, `src/utils/asyncHandler.ts`, `src/middleware/errorHandler.ts` (404 + AppError + Zod + Mongoose + JSON error mapping), `src/controllers/health.controller.ts`, `src/routes/health.routes.ts`, `src/routes/index.ts`, `src/app.ts`, and `src/server.ts`.
- Added 4 test suites (`tests/health.test.ts`, `tests/errorHandler.test.ts`, `tests/env.test.ts`, `tests/db.test.ts`) with 18 total tests.

### What you corrected
- **Shell chaining on Windows PowerShell:** Initial verification command used `&&`, which threw a parser error in Windows PowerShell 5.1; replaced with `; if ($LASTEXITCODE -eq 0) { ... }`.
- **Sandbox network/socket constraints:** `npm install` (network access) and `supertest` integration tests in `tests/health.test.ts` (ephemeral loopback socket binding returning `connect EACCES 127.0.0.1:...`) could not execute inside the isolated sandbox; ran `typecheck` and `build` in the sandbox and executed `npm install` and `jest` outside the sandbox (`4 passed suites, 18/18 tests passing`).

## 3. Module 02 Backend — `02_api_auth`

### Prompt
`Start Module 02 Backend`

### What you got
- Created branch `02_api_auth` from `main` in `/backend`.
- Installed `bcryptjs`, `jsonwebtoken`, `@types/bcryptjs`, `@types/jsonwebtoken`, and `mongodb-memory-server`.
- Added Zod JWT config validation in `src/config/env.ts`, `User` model (`src/models/User.ts`), `token.service.ts`, `auth.service.ts`, `auth.validator.ts`, `validate.ts`, `auth.ts` (`authenticate`, `requireRole`), `auth.controller.ts`, and `auth.routes.ts` mounted at `/api/auth`.
- Added `tests/helpers/dbMemory.ts`, `tests/auth.test.ts`, and `tests/authMiddleware.test.ts`, expanding the suite to 6 test suites / 38 tests.

### What you corrected
- **`mongodb-memory-server` first-run download timeout:** Because `npm install` skipped the package `postinstall` script, the first `jest --runInBand` run had to download the ~77.5 MB `mongod` Windows binary during `beforeAll`, exceeding Jest's 60s timeout and stalling. Verified the binary finished caching into `%USERPROFILE%\.cache\mongodb-binaries\mongod-x64-win32-8.2.6.exe`, cancelled the stuck run, and re-ran Jest — all 6 suites (38/38 tests) passed in 23.56s.

## 4. Module 03 Backend — `03_api_projects`

### Prompt
`Start Module 03 Backend`

### What you got
- Created branch `03_api_projects` from `main` in `/backend`.
- Added `Project` and `ProjectMember` Mongoose models (`src/models/Project.ts`, `src/models/ProjectMember.ts`) with uppercase key normalization, `archived` index, and compound unique `(project, user)` membership index.
- Extended `src/middleware/validate.ts` with `validateParams`, `validateQuery`, and `objectIdSchema`.
- Implemented `src/types/project.types.ts`, `src/validators/project.validator.ts`, `src/services/project.service.ts` (including `assertProjectAccess`, `getMemberProjectIds`, `isProjectMember`, and a task-unassignment cascade hook stub for Module 06), `src/controllers/project.controller.ts`, `src/routes/project.routes.ts`, plus `GET /api/users` (`src/controllers/user.controller.ts`, `src/routes/user.routes.ts`).
- Added comprehensive integration tests in `tests/projects.test.ts`; `typecheck`, `build`, and all 7 Jest suites (48/48 tests) passed cleanly inside the sandbox using the cached MongoDB binary.

### What you corrected
- Verified in initial design that auto-adding `Project.owner` into `ProjectMember` would pollute member rosters when managers create projects they only oversee; kept `Project.owner` separate from `ProjectMember` and added `GET /api/users` so frontend pickers have a ready user lookup endpoint.

## 5. Module 04 Backend — `04_api_tasks_crud`

### Prompt
`Start Module 04 Backend`

### What you got
- Created branch `04_api_tasks_crud` from `main` in `/backend`.
- Added `Task` and `TaskDependency` Mongoose models (`src/models/Task.ts`, `src/models/TaskDependency.ts`), `src/types/task.types.ts`, and `src/validators/task.validator.ts`.
- Implemented `src/services/task.service.ts`, `src/controllers/task.controller.ts`, and `src/routes/task.routes.ts` (exporting `projectTaskRoutes` with `mergeParams: true` mounted under `/api/projects/:projectId/tasks`, plus `/api/tasks/:id` CRUD, manager-only deletion, and same-project dependency management).
- Added integration tests in `tests/tasks.test.ts` covering creation defaults, project-scoping, archived-project task preservation, field updates without lifecycle bypass, manager-only delete with dependency cleanup, and blocking dependency rules.
- Ran `typecheck`, `build`, and `jest --runInBand` cleanly in sandbox: all 8 suites (57/57 tests) passed.

### What you corrected
- Verified test run logs carefully (`tests/tasks.test.ts` added 9 tests bringing total from 48 to 57 across 8 suites) and ensured `PUT /api/tasks/:id` strips/ignores `status` so Module 05's lifecycle transitions remain the sole state-transition path.

## 6. Module 05 Backend — `05_api_task_lifecycle`

### Prompt
`Start Module 05 Backend`

### What you got
- Created branch `05_api_task_lifecycle` from `main` in `/backend`.
- Added `completedAt` to `Task` model/DTO and `allowedTransitions` to `TaskDTO` (`src/models/Task.ts`, `src/types/task.types.ts`).
- Implemented pure lifecycle state machine `src/services/taskLifecycle.service.ts` (`ALLOWED_TRANSITIONS_MAP`, `getAllowedTransitions`, `validateStatusTransition`) and wired `applyTaskStatusTransition` / `transitionTaskStatus` into `src/services/task.service.ts`, `src/validators/task.validator.ts`, `src/controllers/task.controller.ts`, and `PATCH /api/tasks/:id/status` in `src/routes/task.routes.ts`.
- Added exhaustive unit tests for every illegal state transition and HTTP integration tests for full workflow, block/unblock round-trips, blocker-`Done` enforcement, and auth/project access in `tests/taskLifecycle.test.ts` (9 suites, 65/65 tests passing).

### What you corrected
- Ensured `allowedTransitions` omits `Done` while a task in `InReview` has unfinished blockers so the UI only offers currently legal moves, while direct `PATCH /api/tasks/:id/status` calls with `{ status: "Done" }` still return an explicit `400 BLOCKED_BY_DEPENDENCY` message naming the unfinished blocking task(s).

## 7. Module 06 Backend — `06_api_assignments`

### Prompt
`"Start Module 06 Backend"`

### What you got
- Created branch `06_api_assignments` from `main` in `/backend`.
- Added `TaskAssignment` model (`src/models/TaskAssignment.ts`) with compound unique `(task, user)` and `{ user: 1 }` indexes.
- Wired `cascadeUnassignFromProjectTasks` in `src/services/project.service.ts` to delete `TaskAssignment` documents for that project's tasks when removing a project member, and updated `deleteTask` in `src/services/task.service.ts` to clean up assignments.
- Added batch hydration `serializeTasksBatch`, `assignUserToTaskDocument`, `assignUserToTask`, `unassignUserFromTask`, `listTaskAssignees`, and `listMyAssignedTasks` in `src/services/task.service.ts`, plus endpoints `/api/tasks/:id/assignees` (`GET`, `POST`, `DELETE`) and `GET /api/users/me/tasks`.
- Added comprehensive integration tests in `tests/assignments.test.ts`; `typecheck`, `build`, and all 10 Jest suites (72/72 tests) passed.

### What you corrected
- Verified `GET /api/users/me/tasks` filters out tasks inside archived projects by default (with `?includeArchived=true` opt-in) so archived projects stay hidden from default views while preserving underlying assignments if a project is later restored.

## 8. Module 07 Backend — `07_api_search_filter`

### Prompt
`"Start Module 07 Backend`

### What you got
- Created branch `07_api_search_filter` from `main` in `/backend`.
- Added `PaginatedTasksResult` types, `listTasksQuerySchema` (supporting comma-separated `status`/`priority`, escaped regex `search`, `project`, `assignee`, `overdue`, `includeArchived`, `sortBy`, `sortOrder`, `page`, `limit`), and `{ project: 1, updatedAt: -1 }` index on `Task`.
- Implemented `src/services/taskQuery.service.ts` (`queryTasks`, `queryAllFilteredTasks` for Module 08 CSV export), `listTasks` controller, and `GET /api/tasks` route.
- Added integration tests in `tests/taskSearch.test.ts`; `typecheck`, `build`, and all 11 Jest suites (79/79 tests) passed.

### What you corrected
- Caught two classic MongoDB sort pitfalls during design: alphabetical string sorting on `priority` and `null` sorting ahead of real dates on ascending `dueDate`. Used computed `$switch` (`priorityRank`) and `hasDueDate` fields in the aggregation pipeline so both sorts behave semantically.

## 9. Module 08 Backend — `08_api_bulk_ops`

### Prompt
`Start Module 08 Backend`

### What you got
- Created branch `08_api_bulk_ops` from `main` in `/backend`.
- Added `BulkTaskResultItem` / `BulkTaskResponse` types, Zod discriminated-union `bulkTasksSchema` (`status`, `assign`, `unassign`, `dueDate` with `taskIds` deduplication), and `exportTasksQuerySchema`.
- Implemented `src/services/taskBulk.service.ts` (`bulkUpdateTasks`), `src/utils/csv.ts` (`escapeCsvCell`, `formatCsvRow`, `taskToCsvRow`), and controller/routes for `PATCH /api/tasks/bulk` and `GET /api/tasks/export` (mounted prior to `/:id` in `src/routes/task.routes.ts`).
- Added unit and integration tests in `tests/taskBulk.test.ts`; `typecheck`, `build`, and all 12 Jest suites (86/86 tests) passed.

### What you corrected
- Mounted `/export` and `/bulk` before `/:id` in `src/routes/task.routes.ts` so Express does not match `"export"` or `"bulk"` against `validateParams(taskIdParamSchema)`, and escaped spreadsheet formula prefixes (`=`, `+`, `-`, `@`) in `escapeCsvCell`.

---

## 10. Module 09 Backend — `09_api_dashboard`

### Prompt given
> Start Module 09 Backend

### What we built
- Created branch `09_api_dashboard` from `main` in `/backend`.
- Reused and exported `resolveVisibleProjectIds` from `src/services/taskQuery.service.ts` to enforce manager/member visibility, default archived-project exclusion, `?includeArchived=true`, and optional `?project=<id>` scoping.
- Added `DashboardStatsDTO` types (`src/types/dashboard.types.ts`) and Zod `dashboardQuerySchema` (`src/validators/dashboard.validator.ts`).
- Implemented `src/services/dashboard.service.ts` (`getDashboardStats`, plus pure UTC ISO-week helpers `getIsoWeekStart`, `formatIsoWeekKey`, `buildLastWeekBuckets`) using `Task.aggregate` `$facet` (headline counts, `byStatus`, `weeklyCompletions`) and `TaskAssignment.aggregate` combined with `ProjectMember.distinct('user')` (zero-filled `byAssignee`).
- Added `src/controllers/dashboard.controller.ts` and `src/routes/dashboard.routes.ts` (`GET /api/dashboard`), mounted in `src/routes/index.ts`.
- Added unit and integration tests in `tests/dashboard.test.ts`; `typecheck`, `build`, and all 13 Jest suites (90/90 tests) passed.

### What you corrected
- Zero-filled all 5 workflow statuses in `byStatus`, all 8 UTC ISO weeks (`YYYY-Www`) in `weeklyCompletions`, and idle `ProjectMember` users in `byAssignee` cleanly when no tasks or assignments match.

---

## 11. Module 10 Backend — `10_api_history`

### Prompt given
> Start Module 10 Backend

### What we built
- Created branch `10_api_history` from `main` in `/backend`.
- Added `src/types/history.types.ts`, `src/models/HistoryEntry.ts` (immutable `createdAt`, `{ task: 1, createdAt: 1 }` index, Mongoose `pre` hooks blocking non-new `save`, `update*`, `replaceOne`, `delete*`, and `findOneAnd*`), `src/validators/history.validator.ts` (`addTaskCommentSchema`), and `src/services/history.service.ts`.
- Integrated history recording across `createTask` (`created`), `applyTaskFieldUpdates` / `updateTask` / bulk `dueDate` (`field_change`), `addTaskDependency` / `removeTaskDependency` (`field_change` on `blockedBy`), `applyTaskStatusTransition` (`status_change`), `assignUserToTaskDocument` (`assigned`), `unassignUserFromTaskDocument` (`unassigned`), and `project.service.ts#cascadeUnassignFromProjectTasks` (`unassigned` when removing a project member).
- Added `GET /api/tasks/:id/history` and `POST /api/tasks/:id/comments` in `src/controllers/task.controller.ts` and `src/routes/task.routes.ts` (with zero PUT/PATCH/DELETE history/comment endpoints).
- Added integration and immutability tests in `tests/history.test.ts`; `typecheck`, `build`, and all 14 Jest suites (95/95 tests) passed.

### What you corrected
- Caught initial `tsc --noEmit` mismatches (`AppError.forbidden` single-argument signature and missing `updatedAt` in the `PublicUser` fallback) and structured `history.service.ts` as a leaf service so `project.service.ts` and `task.service.ts` avoid circular imports.

---

## 12. Module 11 Backend — `11_api_alerts`

### Prompt given
> Start Module 11 Backend

### What we built
- Created branch `11_api_alerts` from `main` in `/backend`.
- Added `src/types/alert.types.ts`, `src/models/Alert.ts` (`{ task: 1, user: 1 }` unique and `{ user: 1, dismissed: 1 }` indexes, `dueDateSnapshot`), `src/validators/alert.validator.ts`, and `src/services/alert.service.ts` (`listUserAlerts`, `getUserAlertCount`, `dismissAlert`).
- Added `src/controllers/alert.controller.ts` and `src/routes/alert.routes.ts` (`GET /api/alerts`, `GET /api/alerts/count`, `PATCH /api/alerts/:id/dismiss`) mounted under `/api/alerts` in `src/routes/index.ts`.
- Wired `Alert.deleteMany` into `task.service.ts#applyTaskFieldUpdates` (re-triggering dismissed alerts when `dueDate` changes via single or bulk edits), `deleteTask`, `unassignUserFromTaskDocument`, and `project.service.ts#cascadeUnassignFromProjectTasks`.
- Added integration tests in `tests/alerts.test.ts`; `typecheck`, `build`, and all 15 Jest suites (98/98 tests) passed.

### What you corrected
- Switched `applyTaskFieldUpdates` from `input.dueDate!` to `input.dueDate ?? null` for nullable `dueDate` clearing and used atomic `Alert.bulkWrite` `$setOnInsert` upserts so concurrent `/api/alerts` + `/api/alerts/count` requests never collide on the `{ task, user }` unique index.

---

## 13. Module 12 Backend — `12_api_seed_deploy`

### Prompt given
> Start Module 12 Backend

### What we built
- Created branch `12_api_seed_deploy` from `main` in `/backend`.
- Implemented `src/seed.ts` exporting `seedDatabase`, `DEMO_USERS`, and `DEMO_PASSWORD` (`2` managers, `3` members, `5` projects including `1` archived `LEG`, `24` tasks across all statuses/priorities/ISO-week buckets, blocking dependencies, assignments, chronological history/comments, and overdue/dismissed alerts), plus CLI support (`npm run seed`, `seed:reset`, `seed:prod`).
- Added Render blueprint (`render.yaml`) configured for `npm ci && npm run build`, `npm start`, `GET /api/health`, and required env vars, documented all environment variables and seed commands in `README.md`, and populated demo credentials/stack in `documents/SUBMISSION.md`.
- Added integration tests in `tests/seed.test.ts`; `typecheck`, `build`, and all 16 Jest suites (100/100 tests) passed.

### What you corrected
- Used `HistoryEntry.collection.deleteMany({})` inside explicit `--reset` cleanup rather than bypassing or weakening the Schema-level immutability hooks added in Module 10, and computed dashboard dates relative to `getIsoWeekStart(now)` so seeded metrics never go stale.

---

## 14. Module 01 Frontend — `01_ui_setup`

### Prompt given
> Start Module 01 Frontend

### What we built
- Created branch `01_ui_setup` from `main` in `/frontend` (`task-track-web`).
- Scaffolded Vite + React 18 + TypeScript + Tailwind CSS + shadcn/ui theme variables (`src/index.css`, `tailwind.config.ts`, `components.json`), `vite.config.ts`, and `vitest` + `@testing-library/react` (`jsdom`).
- Implemented Axios client (`src/api/client.ts`) with Bearer token provider hook, `getApiErrorMessage`, and `fetchApiHealth`, Zustand drawer store (`src/stores/uiStore.ts`), UI primitives (`Button`, `Badge`, `Card`, `Input`, `Label`), common state components (`PageHeader`, `LoadingState`, `EmptyState`, `ErrorState`), responsive `AppLayout` (`Sidebar` + `Header` + `Outlet`), and shell routes (`AppRoutes` in `src/App.tsx`).
- Added unit and routing tests in `src/__tests__/setup.test.tsx`; `typecheck`, `build`, and Vitest (1 file, 4 tests) passed.

### What you corrected
- Updated `tsconfig.json` (`include: ["src"]`) and switched `vite.config.ts` to ESM `fileURLToPath(new URL('./src', import.meta.url))` + `vitest/config`'s `defineConfig` after `tsc --noEmit` reported missing Node type globals (`__dirname`, `path`) on `vite.config.ts`.

---

## 15. Module 02 Frontend — `02_ui_auth`

### Prompt given
> I have made some chang in the code in header.ts, and api.types.ts . Examine that and continue, with 02 frontend

### What we built
- Created branch `02_ui_auth` from `main` in `/frontend` and committed the alignment fix (`HealthCheckData.database.status` & `Header.tsx` optional chaining matching `/api/health`).
- Implemented token storage (`src/lib/authStorage.ts`), auth API calls (`src/api/auth.ts`), and single-flight 401 auto-refresh + retry interceptor in `src/api/client.ts`.
- Added `AuthContext` & `useAuth` hook (`src/contexts/AuthContext.tsx`, `src/hooks/useAuth.ts`), `ProtectedRoute` / `PublicOnlyRoute` guards (`src/components/auth/`), `LoginPage` (with demo quick-fill preset buttons), `RegisterPage`, and authenticated user/role badge + Sign Out actions in `Sidebar.tsx` and `Header.tsx`.
- Updated `setup.test.tsx` with authenticated test fixtures and added `src/__tests__/auth.test.tsx`; `typecheck`, `build`, and all 2 Vitest test files (9/9 tests) passed.

### What you corrected
- Fixed `HealthCheckData.database` (`{ status }`) in `src/types/api.types.ts` and `Header.tsx` (after manual check against backend `/api/health`) and fixed `auth.test.tsx`'s `beforeEach` mock restoration so `fetchApiHealth` never returned `undefined` across tests.

---

## 16. Module 03 Frontend — `03_ui_projects`

### Prompt given
> Start Module 03 Frontend

### What we built
- Created branch `03_ui_projects` from `main` in `/frontend`.
- Added `src/types/project.types.ts`, `src/api/projects.ts` (active/archived/all listing, detail, create, update, archive/restore, add/remove members), `src/api/users.ts`, and reusable `Modal`, `Textarea`, and `Select` primitives (`src/components/ui/`).
- Implemented `ProjectCard`, `ProjectFormModal` (key auto-uppercase, regex/length validation, owner picker, create/edit support), `ProjectMembersCard` (manager-only member add/remove filtered against existing members), `ProjectsPage` (Active/Archived/All tabs + text search), and `ProjectDetailPage` (banner for archived state, manager controls, members sidebar, tasks panel slot), wired into `src/App.tsx`.
- Added `src/__tests__/projects.test.tsx` and updated `setup.test.tsx` / `auth.test.tsx` `/projects` mocks; `typecheck`, `build`, and all 3 Vitest test files (12/12 tests) passed.

### What you corrected
- Scoped `projects.test.tsx` assertions cleanly with `findByLabelText` (waiting for async `fetchUsers` population) and `getAllByText` (accounting for user names appearing in both `Sidebar`/`Header` and the member list), and mocked `fetchProjects` in `auth.test.tsx` once `/projects` switched from placeholder to live query.

---

## 17. Module 04 Frontend — `04_ui_tasks`

### Prompt given
> Start Module 04 Frontend

### What we built
- Created branch `04_ui_tasks` from `main` in `/frontend`.
- Added `src/types/task.types.ts`, `src/api/tasks.ts` (project tasks, create, detail, update, status transition, delete, add/remove dependencies), and `src/lib/taskUtils.ts` (transition labels, UTC date conversion, overdue check).
- Built `TaskBadges` (`TaskStatusBadge`, `TaskPriorityBadge`), `TaskStatusActions` (renders strictly `task.allowedTransitions` + explanatory hints for blocked/unfinished-blocker `Done` states), `TaskFormModal` (create/edit, clear dueDate to `null`, initial same-project blockers), `TaskDependenciesCard`, `ProjectTasksPanel` (embedded in `ProjectDetailPage`), and `TaskDetailPage` (`/tasks/:id`).
- Added `src/__tests__/tasks.test.tsx` and updated `projects.test.tsx` mocks; `typecheck`, `build`, and all 4 Vitest test files (14/14 tests) passed.

### What you corrected
- Kept existing `projects.test.tsx` isolated from unmocked HTTP requests by adding `fetchProjectTasks` default mock once `ProjectDetailPage` mounted `ProjectTasksPanel`.

---

## 18. Module 05 Frontend — `05_ui_assignments`

### Prompt given
> Start Module 05 Frontend

### What we built
- Created branch `05_ui_assignments` from `main` in `/frontend`.
- Added `fetchProjectMembers` (`src/api/projects.ts`) plus `assignTaskUser`, `unassignTaskUser`, and `fetchMyTasks` (`src/api/tasks.ts`).
- Built `TaskAssigneesCard` (`src/components/tasks/TaskAssigneesCard.tsx`, querying project members only and invalidating task, dashboard, alerts, my-tasks, and history queries on mutations) and `MyTasksPage` (`src/pages/MyTasksPage.tsx`, `/my-tasks` with status filter tabs, `Include archived projects` toggle, overdue badges, and inline `TaskStatusActions`).
- Wired `TaskAssigneesCard` into `TaskDetailPage`, mounted `MyTasksPage` at `/my-tasks` in `src/App.tsx`, added `src/__tests__/assignments.test.tsx`, and aligned `tasks.test.tsx` / `setup.test.tsx` mocks; `typecheck`, `build`, and all 5 Vitest test files (16/16 tests) passed.

### What you corrected
- Preserved `My Assigned Tasks` page heading in `MyTasksPage` matching the Sidebar/Route contract verified by `setup.test.tsx`, and mocked `fetchProjectMembers` / `fetchMyTasks` in existing test suites cleanly.

---

## 19. Module 06 Frontend — `06_ui_search`

### Prompt given
> Start Module 06 Frontend

### What we built
- Created branch `06_ui_search` from `main` in `/frontend`.
- Extended `src/types/task.types.ts` (`TaskSortField`, `SortOrder`, `ListTasksParams`, `PaginatedTasksResult`) and `src/api/tasks.ts` (`buildTaskQueryParams`, `fetchTasks`) matching `GET /api/tasks`.
- Built `src/components/common/Pagination.tsx` (match range/total display, rows-per-page selector, Previous/Next navigation) and `src/components/tasks/TaskFilterBar.tsx` (debounced/submittable search, Project/Assignee/Overdue/Sort selectors, multi-select Status & Priority pill groups, `Include archived projects` toggle, and Reset Filters).
- Extracted reusable `src/components/tasks/TaskSummaryCard.tsx` (shared by `MyTasksPage` and `TasksPage`, with `leadingSlot` ready for Module 07 bulk selection), implemented `src/pages/TasksPage.tsx` with `URLSearchParams` sync, `keepPreviousData`, and `page=1` reset on filter/sort changes, and mounted it at `/tasks` in `src/App.tsx`.
- Updated `setup.test.tsx` navigation mocks and added `src/__tests__/taskSearch.test.tsx`; `typecheck`, `build`, and all 6 Vitest test files (19/19 tests) passed.

### What you corrected
- Renamed the cross-navigation button in `TasksPage`'s header to `View My Tasks` so `/tasks` never exposes two links named `My Tasks` (which collided with the sidebar link assertion in `setup.test.tsx`).

---

## 20. Module 07 Frontend — `07_ui_bulk_csv`

### Prompt given
> Start Module 07 Frontend.

### What we built
- Created branch `07_ui_bulk_csv` from `main` in `/frontend`.
- Added `BulkTaskAction`, `BulkTasksInput`, `BulkTaskResultItem`, and `BulkTaskResponse` (`src/types/task.types.ts`), `parseContentDispositionFilename` / `triggerBlobDownload` (`src/lib/download.ts`), and `bulkUpdateTasks` / `exportTasksCsv` (`src/api/tasks.ts`, stripping pagination params and parsing `Blob` JSON errors cleanly).
- Built `BulkTaskToolbar` & `BulkTaskResultBanner` (`src/components/tasks/BulkTaskToolbar.tsx`) supporting batch status changes, user assign/unassign, due-date set/clear, max-100 batch guard, cache invalidation across task/dashboard/alert/history queries, and per-task partial failure summaries.
- Integrated per-row and `"Select all on page"` checkboxes, bulk selection retention for failed items, and the `Export CSV` header action into `TasksPage` (`src/pages/TasksPage.tsx`).
- Added `src/__tests__/bulkAndCsv.test.tsx` (`typecheck`, `vite build`, and all 7 Vitest test files / 22 tests passing).

### What you corrected
- Added safe `URL.createObjectURL` / `URL.revokeObjectURL` descriptor stubbing + restoration in `bulkAndCsv.test.tsx` for deterministic `jsdom` CSV Blob download verification.

---

## 21. Module 08 Frontend — `08_ui_dashboard`

### Prompt given
> Start Module 08 Frontend

### What we built
- Created branch `08_ui_dashboard` from `main` in `/frontend`.
- Added `src/types/dashboard.types.ts` (`DashboardStatsDTO`, `StatusBreakdown`, `AssigneeBreakdownItem`, `WeeklyCompletionPoint`, `DashboardQueryParams`) and `src/api/dashboard.ts` (`buildDashboardQueryParams`, `fetchDashboardStats`) matching `GET /api/dashboard`.
- Built modular widgets under `src/components/dashboard/`: `DashboardKpiGrid` (Open, Overdue, Due This Week, Completed This Week with `/tasks?...` drill-down links), `StatusBreakdownChart` (stacked distribution + per-status progress links), `WeeklyCompletionsChart` (8 UTC ISO-week vertical bar chart), and `AssigneeWorkloadCard` (open/total bars, overdue badges, and zero-task member support).
- Implemented `DashboardPage` (`src/pages/DashboardPage.tsx`) with project filter + `Include archived projects` toggle, mounted it at `/` in `src/App.tsx`, added `src/__tests__/dashboard.test.tsx`, and added default `fetchDashboardStats` mocks in `setup.test.tsx` and `auth.test.tsx` (`typecheck`, `vite build`, and all 8 Vitest test files / 24 tests passing).

### What you corrected
- Kept header CTA links cleanly labeled (`Browse Projects`, `Explore Tasks`) and seeded `/` navigation mocks in `setup.test.tsx` and `auth.test.tsx` cleanly to avoid link collisions or unmocked XHR noise.

---

## 22. Module 09 Frontend — `09_ui_history`

### Prompt given
> Start Module 09 Frontend

### What we built
- Created branch `09_ui_history` from `main` in `/frontend`.
- Added `src/types/history.types.ts` (`HistoryAction`, `HistoryUserSnapshot`, `HistoryBlockerSnapshot`, `HistoryEntryDTO`) and `fetchTaskHistory` / `addTaskComment` helpers in `src/api/tasks.ts`.
- Built `TaskHistoryCard` (`src/components/tasks/TaskHistoryCard.tsx`) with `describeHistoryEntry` human-readable diff formatting across all backend event types (`created`, `status_change`, `field_change`, `assigned`, `unassigned`, `comment`), chronological timeline UI with zero edit/delete actions, `All`/`Changes`/`Comments` filter pills, and validated comment form (`<= 2000` chars).
- Mounted `<TaskHistoryCard taskId={task.id} />` in `TaskDetailPage` (`src/pages/TaskDetailPage.tsx`), added `src/__tests__/history.test.tsx`, and added default `fetchTaskHistory` mocks to `tasks.test.tsx` and `assignments.test.tsx` (`typecheck`, `vite build`, and all 9 Vitest test files / 26 tests passing).

### What you corrected
- Kept existing `TaskDetailPage` suites isolated by mocking `fetchTaskHistory` in `tasks.test.tsx` and `assignments.test.tsx`.

---

## 23. Module 10 Frontend — `10_ui_alerts`

### Prompt given
> Start Module 10 Frontend

### What we built
- Created branch `10_ui_alerts` from `main` in `/frontend`.
- Added `src/types/alert.types.ts` (`AlertTaskSummary`, `AlertDTO`, `AlertListResponse`, `AlertCountResponse`) and `src/api/alerts.ts` (`fetchAlerts`, `fetchAlertsCount`, `dismissAlert`).
- Wired live `fetchAlertsCount` querying into `AppLayout` (`src/components/layout/AppLayout.tsx`, key `['alerts', 'count']`) driving both `Sidebar` and `Header` overdue badge indicators.
- Built `AlertsPage` (`src/pages/AlertsPage.tsx`, key `['alerts', 'list']`) showing active overdue alerts with project badge, status/priority/overdue badges, due date metadata, `Open Task`, `Dismiss` (`PATCH /api/alerts/:id/dismiss`), and `Refresh` trigger, and mounted it at `/alerts` in `src/App.tsx`.
- Added `src/__tests__/alerts.test.tsx` and added `fetchAlertsCount` (plus `fetchAlerts` in `setup.test.tsx`) default mocks across existing `AppLayout`-rendered tests (`typecheck`, `vite build`, and all 10 Vitest test files / 28 tests passing).

### What you corrected
- Separated `['alerts', 'list']` and `['alerts', 'count']` cache keys while preserving `['alerts']` prefix invalidation so task mutations and alert dismissals refresh both the notification badge and alerts list without type collisions.

---

## 24. Module 11 Frontend — `11_ui_polish_deploy`

### Prompt given
> Start Module 11 Frontend.

### What we built
- Created branch `11_ui_polish_deploy` from `main` in `/frontend`.
- Added `frontend/vercel.json` SPA rewrite (`/(.*) -> /index.html`) for production deep-link support on Vercel.
- Implemented `AppErrorBoundary` (`src/components/common/AppErrorBoundary.tsx`) wrapping `<App />` (`src/App.tsx`), removed unused placeholder `ShellPages.tsx`, and added `AppErrorBoundary` recovery unit test coverage in `src/__tests__/setup.test.tsx`.
- Executed full-stack verification: Backend (`/backend`: `tsc --noEmit`, `tsc -p tsconfig.build.json`, 16 Jest suites / 100 tests passing) and Frontend (`/frontend`: `tsc --noEmit`, `vite build`, 10 Vitest suites / 29 tests passing).
- Finalized `/frontend/README.md`, `documents/SUBMISSION.md`, synced `docs/*`, and `progress.md` (**100% of Backend Modules 01–12 and Frontend Modules 01–11 complete**).

### What you corrected
- Updated `documents/SUBMISSION.md` goal statuses from `Partial (BE Done / FE Pending)` to `Done` across all 10 Core Goals once Frontend Modules 01–11 finished and passed verification.
