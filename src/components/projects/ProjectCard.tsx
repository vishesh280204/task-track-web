import { Archive, ArchiveRestore, ArrowRight, Pencil, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ProjectDTO } from '@/types/project.types';

interface ProjectCardProps {
  project: ProjectDTO;
  isManager: boolean;
  isTogglingArchive?: boolean;
  onEdit: (project: ProjectDTO) => void;
  onToggleArchive: (project: ProjectDTO) => void;
}

export function ProjectCard({
  project,
  isManager,
  isTogglingArchive = false,
  onEdit,
  onToggleArchive,
}: ProjectCardProps) {
  return (
    <Card className="flex flex-col justify-between transition-shadow hover:shadow-md">
      <div>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-md border bg-secondary/70 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
              {project.key}
            </span>
            {project.archived ? (
              <Badge variant="warning">Archived</Badge>
            ) : (
              <Badge variant="success">Active</Badge>
            )}
          </div>
          <CardTitle className="pt-2 text-lg">
            <Link
              to={`/projects/${project.id}`}
              className="text-slate-900 hover:text-primary hover:underline"
            >
              {project.name}
            </Link>
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-3 pb-4">
          <p className="line-clamp-2 min-h-[2.5rem] text-sm text-muted-foreground">
            {project.description || 'No project description provided.'}
          </p>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <User className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Owner: {project.owner.name}</span>
          </div>
        </CardContent>
      </div>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <Link to={`/projects/${project.id}`}>
          <Button variant="outline" size="sm" className="gap-1.5">
            <span>Open</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>

        {isManager ? (
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Edit ${project.name}`}
              onClick={() => onEdit(project)}
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label={`${project.archived ? 'Restore' : 'Archive'} ${project.name}`}
              disabled={isTogglingArchive}
              onClick={() => onToggleArchive(project)}
              className={
                project.archived
                  ? 'text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800'
                  : 'text-amber-700 hover:bg-amber-50 hover:text-amber-800'
              }
            >
              {project.archived ? (
                <>
                  <ArchiveRestore className="h-3.5 w-3.5" />
                  <span>Restore</span>
                </>
              ) : (
                <>
                  <Archive className="h-3.5 w-3.5" />
                  <span>Archive</span>
                </>
              )}
            </Button>
          </div>
        ) : null}
      </CardFooter>
    </Card>
  );
}
