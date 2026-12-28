import { Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { DataTableColumn } from '@/components/shared/DataTable';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import type { EnrollmentLedgerRow } from '@/features/enrollments/enrollmentsApi';

interface EnrollmentColumnActions {
  onRemove: (row: EnrollmentLedgerRow) => void;
}

/** Build table columns for the Admin Enrollment ledger aligned with students and instructors. */
export function getEnrollmentColumns({
  onRemove,
}: EnrollmentColumnActions): DataTableColumn<EnrollmentLedgerRow>[] {
  return [
    {
      key: 'id',
      header: 'Enrollment ID',
      render: (row) => (
        <span className="font-mono text-xs font-medium text-muted-foreground">
          {row.enrollment.id}
        </span>
      ),
    },
    {
      key: 'student',
      header: 'Student',
      render: (row) =>
        row.student ? (
          <div className="min-w-0">
            <Link
              to={`/admin/users/${row.student.id}`}
              className="block truncate font-semibold text-foreground hover:text-primary hover:underline"
            >
              {row.student.name}
            </Link>
            <p className="truncate text-xs text-muted-foreground">{row.student.email}</p>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">
            Removed student ({row.enrollment.userId})
          </span>
        ),
    },
    {
      key: 'course',
      header: 'Course & Instructor',
      render: (row) => (
        <div className="min-w-0">
          {row.course ? (
            <Link
              to={`/admin/courses/${row.course.id}/edit`}
              className="block truncate font-medium text-foreground hover:text-primary hover:underline"
            >
              {row.course.title}
            </Link>
          ) : (
            <span className="block truncate text-xs text-muted-foreground">
              Removed course ({row.enrollment.courseId})
            </span>
          )}
          <p className="truncate text-xs text-muted-foreground">
            Instructor:{' '}
            {row.instructor ? (
              <Link
                to={`/admin/users/${row.instructor.id}`}
                className="font-medium text-foreground/80 hover:text-primary hover:underline"
              >
                {row.instructor.name}
              </Link>
            ) : (
              'Unassigned'
            )}
          </p>
        </div>
      ),
    },
    {
      key: 'payment',
      header: 'Payment',
      render: (row) => (
        <span className="font-medium text-foreground">{row.paymentLabel}</span>
      ),
    },
    {
      key: 'state',
      header: 'State',
      render: (row) => <StatusBadge status={row.state} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (row) => (
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={() => onRemove(row)}
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          aria-label={`Remove enrollment ${row.enrollment.id}`}
          title="Remove enrollment"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      ),
    },
  ];
}
