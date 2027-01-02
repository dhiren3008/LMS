import {
  Activity as ActivityIcon,
  BookPlus,
  CheckCircle2,
  ClipboardEdit,
  ClipboardPlus,
  FileCheck2,
  FileUp,
  ListChecks,
  Upload,
  UserCog,
  UserPlus,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from 'cn';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { DashboardActivityItem } from '@/features/dashboards/adminDashboardApi';
import { formatRelativeOrDateIST } from '@/lib/utils';

interface RecentActivitiesCardProps {
  activities: DashboardActivityItem[];
  isLoading: boolean;
}

interface ActionMeta {
  icon: LucideIcon;
  iconClass: string;
  verb: string;
}

const ACTION_META: Record<string, ActionMeta> = {
  enrolled_student: {
    icon: UserPlus,
    iconClass: 'text-primary',
    verb: 'enrolled',
  },
  enrolled_course: {
    icon: UserPlus,
    iconClass: 'text-primary',
    verb: 'enrolled in',
  },
  completed_course: {
    icon: CheckCircle2,
    iconClass: 'text-success',
    verb: 'completed',
  },
  completed_quiz: {
    icon: ListChecks,
    iconClass: 'text-success',
    verb: 'completed quiz',
  },
  submitted_assignment: {
    icon: FileUp,
    iconClass: 'text-chart-4',
    verb: 'submitted',
  },
  graded_submission: {
    icon: FileCheck2,
    iconClass: 'text-success',
    verb: 'graded',
  },
  created_quiz: {
    icon: ClipboardPlus,
    iconClass: 'text-primary',
    verb: 'created quiz',
  },
  updated_quiz: {
    icon: ClipboardEdit,
    iconClass: 'text-warning',
    verb: 'updated quiz',
  },
  created_course: {
    icon: BookPlus,
    iconClass: 'text-chart-4',
    verb: 'created',
  },
  published_course: {
    icon: Upload,
    iconClass: 'text-success',
    verb: 'published',
  },
  updated_user: {
    icon: UserCog,
    iconClass: 'text-warning',
    verb: 'updated',
  },
};

const FALLBACK_ACTION: ActionMeta = {
  icon: ActivityIcon,
  iconClass: 'text-muted-foreground',
  verb: 'updated',
};

/** Displays the latest persisted platform activities with IST relative timestamps. */
export function RecentActivitiesCard({
  activities,
  isLoading,
}: RecentActivitiesCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-base">Recent activities</CardTitle>
        <Link
          to="/admin/enrollments"
          className="text-xs font-medium text-primary hover:underline"
        >
          View all
        </Link>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="flex items-start gap-3">
                <div className="h-7 w-7 shrink-0 animate-pulse rounded-full bg-muted" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-4 w-full animate-pulse rounded bg-muted" />
                  <div className="h-3 w-20 animate-pulse rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : activities.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No recent platform activities recorded yet.
          </p>
        ) : (
          <ul className="space-y-4">
            {activities.map((item) => {
              const meta = ACTION_META[item.action] ?? FALLBACK_ACTION;
              const Icon = meta.icon;
              const { display, fullIST } = formatRelativeOrDateIST(item.createdAt);

              return (
                <li key={item.id} className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary">
                    <Icon className={cn('h-3.5 w-3.5', meta.iconClass)} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-snug text-foreground">
                      <span className="font-medium">{item.actorName}</span> {meta.verb}{' '}
                      <span className="font-medium">{item.targetTitle}</span>
                    </p>
                    <p
                      title={fullIST}
                      className="mt-0.5 text-xs text-muted-foreground"
                    >
                      {display}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
