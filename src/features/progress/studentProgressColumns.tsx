import { Eye } from 'lucide-react';
import type { DataTableColumn } from '@/components/shared/DataTable';
import { StatusBadge, type BadgeStatus } from '@/components/shared/StatusBadge';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { Button } from '@/components/ui/button';
import type {
  StudentProgressRow,
  StudentProgressStatus,
} from '@/features/progress/studentProgressApi';
import { formatRelativeOrDateIST } from '@/lib/utils';

export const STUDENT_PROGRESS_BADGE_MAP: Record<
  StudentProgressStatus,
  { status: BadgeStatus; label: string }
> = {
  completed: { status: 'completed', label: 'Completed' },
  on_track: { status: 'active', label: 'On track' },
  needs_attention: { status: 'late', label: 'Needs attention' },
};

interface StudentProgressColumnOptions {
  showCourse: boolean;
  onViewDetails: (row: StudentProgressRow) => void;
}

/** Build DataTable column definitions for the Instructor Student Progress Tracker. */
export function getStudentProgressColumns({
  showCourse,
  onViewDetails,
}: StudentProgressColumnOptions): DataTableColumn<StudentProgressRow>[] {
  return [
    {
      key: 'student',
      header: 'Student',
      render: (row) => (
        <div className="flex min-w-52 items-center gap-3">
          <UserAvatar name={row.studentName} src={row.studentAvatar} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-medium text-foreground">{row.studentName}</p>
            <p className="truncate text-xs text-muted-foreground">
              {showCourse ? row.courseTitle : row.studentEmail}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'lessons',
      header: 'Lessons Completed',
      render: (row) => (
        <div className="min-w-36 space-y-1.5">
          <p className="text-sm text-foreground">
            {row.totalLessons > 0
              ? `${row.lessonsCompleted} / ${row.totalLessons} (${row.progressPercent}%)`
              : `${row.progressPercent}%`}
          </p>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={row.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${row.studentName} lesson progress`}
          >
            <div
              className={
                row.progressPercent === 100
                  ? 'h-full rounded-full bg-success transition-all'
                  : 'h-full rounded-full bg-primary transition-all'
              }
              style={{ width: `${row.progressPercent}%` }}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'quizAvg',
      header: 'Quiz Avg',
      render: (row) =>
        row.quizAvgPercent !== null ? (
          <span className="font-medium text-foreground">{row.quizAvgPercent}%</span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      key: 'lastActive',
      header: 'Last Active',
      render: (row) => {
        const { display, fullIST } = formatRelativeOrDateIST(row.lastActiveAt);
        return (
          <span className="text-sm text-muted-foreground" title={fullIST}>
            {display}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const badge = STUDENT_PROGRESS_BADGE_MAP[row.status];
        return <StatusBadge status={badge.status} label={badge.label} />;
      },
    },
    {
      key: 'action',
      header: 'Action',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (row) => (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onViewDetails(row)}
        >
          <Eye className="h-3.5 w-3.5" />
          Details
        </Button>
      ),
    },
  ];
}
