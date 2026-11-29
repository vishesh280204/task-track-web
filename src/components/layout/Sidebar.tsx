import {
  Bell,
  CheckSquare,
  FolderKanban,
  Layers3,
  LayoutDashboard,
  ListChecks,
  LogIn,
  X,
} from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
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
          <Link
            to="/login"
            onClick={closeSidebar}
            className="flex items-center gap-2.5 rounded-lg border bg-secondary/50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-accent"
          >
            <LogIn className="h-3.5 w-3.5 text-primary" />
            <span>Sign In (Module 02)</span>
          </Link>
        </div>
      </aside>
    </>
  );
}
