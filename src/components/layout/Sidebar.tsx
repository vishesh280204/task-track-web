import {
  Bell,
  CheckSquare,
  FolderKanban,
  Layers3,
  LayoutDashboard,
  ListChecks,
  LogOut,
  X,
} from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/stores/uiStore';

interface SidebarProps {
  alertCount?: number;
}

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  showAlertBadge?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/tasks', label: 'All Tasks', icon: ListChecks },
  { to: '/my-tasks', label: 'My Tasks', icon: CheckSquare },
  { to: '/alerts', label: 'Alerts', icon: Bell, showAlertBadge: true },
];

export function Sidebar({ alertCount = 0 }: SidebarProps) {
  const { sidebarOpen, closeSidebar } = useUiStore();
  const { user, isManager, logout } = useAuth();

  const handleLogout = () => {
    closeSidebar();
    logout();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {sidebarOpen ? (
        <div
          aria-hidden="true"
          onClick={closeSidebar}
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-xs lg:hidden"
        />
      ) : null}

      <aside
        aria-label="Primary navigation"
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r bg-card transition-transform duration-200 ease-in-out lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b px-5">
          <Link
            to="/"
            onClick={closeSidebar}
            className="flex items-center gap-2.5 text-slate-900"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Layers3 className="h-4 w-4" />
            </div>
            <div>
              <span className="block text-sm font-bold tracking-tight">
                TaskTrack
              </span>
              <span className="block text-[11px] font-medium text-muted-foreground">
                Client Delivery Suite
              </span>
            </div>
          </Link>

          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={closeSidebar}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={closeSidebar}
                className={({ isActive }) =>
                  cn(
                    'flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-slate-600 hover:bg-accent hover:text-slate-900'
                  )
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.showAlertBadge && alertCount > 0 ? (
                  <span
                    aria-label="Overdue alert count"
                    className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-rose-600 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white"
                  >
                    {alertCount}
                  </span>
                ) : null}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t p-3">
          {user ? (
            <div className="space-y-2.5 rounded-lg border bg-secondary/40 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {user.email}
                  </p>
                </div>
                <Badge
                  variant={isManager ? 'default' : 'secondary'}
                  className="shrink-0 capitalize"
                >
                  {user.role}
                </Badge>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="w-full justify-center gap-2 text-xs"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </Button>
            </div>
          ) : null}
        </div>
      </aside>
    </>
  );
}
