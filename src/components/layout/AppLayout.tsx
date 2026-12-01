import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { fetchAlertsCount } from '@/api/alerts';
import { useAuth } from '@/hooks/useAuth';
import { useUiStore } from '@/stores/uiStore';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

interface AppLayoutProps {
  alertCount?: number;
}

export function AppLayout({ alertCount }: AppLayoutProps) {
  const { closeSidebar } = useUiStore();
  const { isAuthenticated } = useAuth();

  const { data: fetchedAlertCount } = useQuery({
    queryKey: ['alerts', 'count'],
    queryFn: fetchAlertsCount,
    enabled: isAuthenticated && alertCount === undefined,
    retry: false,
    staleTime: 30_000,
  });

  const resolvedAlertCount = alertCount ?? fetchedAlertCount ?? 0;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeSidebar();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeSidebar]);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar alertCount={resolvedAlertCount} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header alertCount={resolvedAlertCount} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
