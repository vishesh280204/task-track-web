import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="w-full max-w-md">
        <EmptyState
          title="Page not found"
          description="The requested route does not exist inside TaskTrack."
          action={
            <Link to="/">
              <Button size="sm">Return to Dashboard</Button>
            </Link>
          }
        />
      </div>
    </div>
  );
}
