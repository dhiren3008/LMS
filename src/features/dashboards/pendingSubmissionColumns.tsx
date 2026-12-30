import type { DataTableColumn } from '@/components/shared/DataTable';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import type { PendingSubmissionRow } from '@/features/dashboards/instructorDashboardApi';
import { formatFileSize } from '@/lib/file';
import { formatRelativeOrDateIST } from '@/lib/utils';

export const PENDING_SUBMISSION_COLUMNS: DataTableColumn<PendingSubmissionRow>[] = [
  {
    key: 'student',
    header: 'Student',
    render: (row) => {
      const { display, fullIST } = formatRelativeOrDateIST(row.submittedAt);
      return (
        <div>
          <p className="font-medium text-foreground">{row.studentName}</p>
          <p className="text-xs text-muted-foreground" title={fullIST}>
            Submitted {display}
          </p>
        </div>
      );
    },
  },
  {
    key: 'assignment',
    header: 'Assignment & File',
    render: (row) => (
      <div className="min-w-44">
        <p className="font-medium text-foreground">{row.assignmentTitle}</p>
        <p className="text-xs text-muted-foreground">
          {row.fileName} ({formatFileSize(row.fileSize)})
        </p>
      </div>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    render: (row) => (
      <StatusBadge
        status={row.isLate ? 'late' : 'on time'}
        label={row.isLate ? 'Late submission' : 'On time'}
      />
    ),
  },
  {
    key: 'action',
    header: 'Action',
    headerClassName: 'text-right',
    className: 'text-right',
    render: () => (
      <Button
        type="button"
        size="sm"
        disabled
        title="Grading opens when Assignments & Grading is built next"
      >
        Grade submission
      </Button>
    ),
  },
];
