import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { PublicOnlyRoute } from "@/components/auth/PublicOnlyRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { AuthProvider } from "@/contexts/AuthContext";
import { LoginPage } from "@/pages/LoginPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { DashboardShellPage, PlaceholderModulePage } from "@/pages/ShellPages";
import { AuthTokens, PublicUser } from "@/types/auth.types";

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

export interface AppRoutesProps {
  initialUser?: PublicUser | null;
  initialTokens?: AuthTokens | null;
}

export function AppRoutes({ initialUser, initialTokens }: AppRoutesProps = {}) {
  return (
    <AuthProvider initialUser={initialUser} initialTokens={initialTokens}>
      <Routes>
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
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
        </Route>
      </Routes>
    </AuthProvider>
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
