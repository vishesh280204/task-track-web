import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { NotFoundPage } from '@/pages/NotFoundPage';
import {
  DashboardShellPage,
  PlaceholderModulePage,
} from '@/pages/ShellPages';

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });
}

export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <div className="mx-auto max-w-3xl p-6">
            <PlaceholderModulePage
              title="Sign In"
              description="Email and password authentication with JWT access & refresh rotation."
              moduleLabel="UI Module 02"
            />
          </div>
        }
      />
      <Route
        path="/register"
        element={
          <div className="mx-auto max-w-3xl p-6">
            <PlaceholderModulePage
              title="Create Account"
              description="Self-service member registration for workspace collaboration."
              moduleLabel="UI Module 02"
            />
          </div>
        }
      />

      <Route element={<AppLayout />}>
        <Route path="/" element={<DashboardShellPage />} />
        <Route
          path="/projects"
          element={
            <PlaceholderModulePage
              title="Projects"
              description="Create, edit, archive, and manage client project rosters."
              moduleLabel="UI Module 03"
            />
          }
        />
        <Route
          path="/projects/:id"
          element={
            <PlaceholderModulePage
              title="Project Detail"
              description="Project task board, member roster, and dependency workflows."
              moduleLabel="UI Module 03 / 04"
            />
          }
        />
        <Route
          path="/tasks"
          element={
            <PlaceholderModulePage
              title="All Tasks"
              description="Global server-side search, multi-filter, sort, bulk actions, and CSV export."
              moduleLabel="UI Module 06 / 07"
            />
          }
        />
        <Route
          path="/tasks/:id"
          element={
            <PlaceholderModulePage
              title="Task Detail & Timeline"
              description="Lifecycle transitions, blocking tasks, immutable audit history, and comments."
              moduleLabel="UI Module 04 / 09"
            />
          }
        />
        <Route
          path="/my-tasks"
          element={
            <PlaceholderModulePage
              title="My Assigned Tasks"
              description="Cross-project view of tasks currently assigned to you."
              moduleLabel="UI Module 05"
            />
          }
        />
        <Route
          path="/alerts"
          element={
            <PlaceholderModulePage
              title="Overdue Alerts"
              description="Active overdue deliverables with dismissal and due-date re-triggering."
              moduleLabel="UI Module 10"
            />
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

const defaultQueryClient = createAppQueryClient();

export function App() {
  return (
    <QueryClientProvider client={defaultQueryClient}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
