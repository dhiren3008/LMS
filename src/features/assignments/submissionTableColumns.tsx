import type { DataTableColumn } from '@/components/shared/DataTable';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import type { SubmissionRow } from '@/features/assignments/assignmentsApi';
import { formatFileSize } from '@/lib/file';
import { formatRelativeOrDateIST } from '@/lib/utils';

interface SubmissionColumnActions {
  onGrade: (submission: SubmissionRow) => void;
}

/** Build table columns for the Instructor Submissions Queue. */
export function getSubmissionTableColumns({
  onGrade,
}: SubmissionColumnActions): DataTableColumn<SubmissionRow>[] {
  return [
    {
      key: 'student',
      header: 'Student',
      render: (row) => {
        const { display, fullIST } = formatRelativeOrDateIST(row.submittedAt);
        return (
          <div className="min-w-36">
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
        <div className="min-w-52">
          <p className="font-medium text-foreground">{row.assignmentTitle}</p>
          <p className="text-xs text-muted-foreground">{row.courseTitle}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {row.fileName} ({formatFileSize(row.fileSize)}) · v{row.version}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge
            status={row.isLate ? 'late' : 'on time'}
            label={row.isLate ? 'Late submission' : 'On time'}
          />
          {row.marks !== null && <StatusBadge status="graded" />}
        </div>
      ),
    },
    {
      key: 'marks',
      header: 'Marks',
      render: (row) =>
        row.marks !== null ? (
          <span className="font-semibold text-foreground">
            {row.marks} / {row.maxMarks}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">Pending</span>
        ),
    },
    {
      key: 'action',
      header: 'Action',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (row) => {
        const isGraded = row.marks !== null;
        return (
          <Button
            type="button"
            size="sm"
            variant={isGraded ? 'outline' : 'default'}
            onClick={() => onGrade(row)}
          >
            {isGraded ? 'Edit grade' : 'Grade submission'}
          </Button>
        );
      },
    },
  ];
}