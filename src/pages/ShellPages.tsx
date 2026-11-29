import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export function DashboardShellPage() {
  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Executive portfolio overview, task lifecycle breakdown, and delivery velocity."
        actions={
          <Link to="/projects">
            <Button size="sm">Browse Projects</Button>
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Open Tasks', detail: 'Wired in UI Module 08' },
          { label: 'Overdue Tasks', detail: 'Wired in UI Module 08' },
          { label: 'Due This Week', detail: 'Wired in UI Module 08' },
          { label: 'Completed This Week', detail: 'Wired in UI Module 08' },
        ].map((metric) => (
          <Card key={metric.label}>
            <CardHeader className="pb-2">
              <CardDescription>{metric.label}</CardDescription>
              <CardTitle className="text-2xl font-bold text-slate-900">
                —
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Badge variant="secondary">{metric.detail}</Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-6">
        <EmptyState
          title="Application shell configured"
          description="React 18, Tailwind CSS, TanStack Query, Zustand, Axios, and React Router are ready. Sign-in and live workspace views will be layered incrementally across Modules 02–11."
        />
      </div>
    </div>
  );
}

interface PlaceholderModulePageProps {
  title: string;
  description: string;
  moduleLabel: string;
}

export function PlaceholderModulePage({
  title,
  description,
  moduleLabel,
}: PlaceholderModulePageProps) {
  return (
    <div>
      <PageHeader
        title={title}
        description={description}
        actions={<Badge variant="info">{moduleLabel}</Badge>}
      />
      <EmptyState
        title={`${title} view pending`}
        description={`This route is wired into the application shell and will be implemented in ${moduleLabel}.`}
        action={
          <Link to="/">
            <Button variant="outline" size="sm">
              Back to Dashboard
            </Button>
          </Link>
        }
      />
    </div>
  );
}
