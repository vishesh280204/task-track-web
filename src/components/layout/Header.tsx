import { useQuery } from "@tanstack/react-query";
import { Bell, Menu } from "lucide-react";
import { Link } from "react-router-dom";
import { fetchApiHealth } from "@/api/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useUiStore } from "@/stores/uiStore";

interface HeaderProps {
  alertCount?: number;
}

export function Header({ alertCount = 0 }: HeaderProps) {
  const { toggleSidebar } = useUiStore();

  const { data: health, isError } = useQuery({
    queryKey: ["api-health"],
    queryFn: fetchApiHealth,
    retry: false,
    staleTime: 60_000,
  });

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-card/90 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Open navigation menu"
          onClick={toggleSidebar}
          className="lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div className="hidden sm:block">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Workspace Operations
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {health ? (
          <Badge variant="success" className="hidden sm:inline-flex">
            API {health.status.toUpperCase()} (
            {health.database?.status ?? "unknown"})
          </Badge>
        ) : isError ? (
          <Badge variant="warning" className="hidden sm:inline-flex">
            API Offline
          </Badge>
        ) : (
          <Badge variant="secondary" className="hidden sm:inline-flex">
            API Ready
          </Badge>
        )}

        <Link
          to="/alerts"
          aria-label="View overdue alerts"
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border bg-card text-slate-600 transition-colors hover:bg-accent hover:text-slate-900"
        >
          <Bell className="h-4 w-4" />
          {alertCount > 0 ? (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-semibold text-white">
              {alertCount}
            </span>
          ) : null}
        </Link>
      </div>
    </header>
  );
}
