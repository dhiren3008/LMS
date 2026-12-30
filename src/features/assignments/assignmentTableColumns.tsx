import { Pencil, Trash2 } from 'lucide-react';
import type { DataTableColumn } from '@/components/shared/DataTable';
import { Button } from '@/components/ui/button';
import type { AssignmentRow } from '@/features/assignments/assignmentsApi';
import { formatDateTimeIST } from '@/lib/utils';

interface AssignmentColumnActions {
  onEdit: (assignment: AssignmentRow) => void;
  onDelete: (assignment: AssignmentRow) => void;
}

/** Build table columns for the Instructor Assignments management table. */
export function getAssignmentTableColumns({
  onEdit,
  onDelete,
}: AssignmentColumnActions): DataTableColumn<AssignmentRow>[] {
  return [
    {
      key: 'assignment',
      header: 'Assignment',
      render: (row) => (
        <div className="min-w-52">
          <p className="font-medium text-foreground">{row.title}</p>
          <p className="text-xs text-muted-foreground">{row.courseTitle}</p>
        </div>
      ),
    },
    {
      key: 'deadline',
      header: 'Deadline (IST)',
      render: (row) => (
        <span className="text-sm text-foreground">{formatDateTimeIST(row.deadline)}</span>
      ),
    },
    {
      key: 'maxMarks',
      header: 'Max Marks',
      render: (row) => (
        <span className="font-medium text-foreground">{row.maxMarks}</span>
      ),
    },
    {
      key: 'submissions',
      header: 'Submissions',
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-foreground">
            {row.submissionCount} {row.submissionCount === 1 ? 'submission' : 'submissions'}
          </p>
          <p className="text-muted-foreground">
            {row.pendingCount > 0 ? `${row.pendingCount} pending review` : 'All reviewed'}
          </p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => onEdit(row)}
            aria-label={`Edit ${row.title}`}
            title="Edit assignment"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => onDelete(row)}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            aria-label={`Delete ${row.title}`}
            title="Delete assignment"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];
}