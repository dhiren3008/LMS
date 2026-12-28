import { Link } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface StarterDashboardProps {
  title: string;
  description: string;
  upcomingNote: string;
}

/** Shared Phase 2 welcome layout for role dashboards before Phases 3-6 add full widgets. */
export function StarterDashboard({
  title,
  description,
  upcomingNote,
}: StarterDashboardProps) {
  const currentUser = useAppSelector((state) => state.auth.currentUser);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        {currentUser && <StatusBadge status={currentUser.role} />}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Welcome, {currentUser?.name ?? 'User'}</CardTitle>
          <CardDescription>{upcomingNote}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Link to="/profile" className={buttonVariants()}>
            Manage Profile
          </Link>
          <Link
            to={
              currentUser?.role === 'admin'
                ? '/admin/courses'
                : currentUser?.role === 'instructor'
                  ? '/instructor/courses'
                  : '/courses'
            }
            className={buttonVariants({ variant: 'outline' })}
          >
            {currentUser?.role === 'admin'
              ? 'Manage Courses'
              : currentUser?.role === 'instructor'
                ? 'My Courses'
                : 'Browse Courses'}
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
