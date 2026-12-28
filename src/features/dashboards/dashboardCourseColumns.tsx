import { Link } from 'react-router-dom';
import type { DataTableColumn } from '@/components/shared/DataTable';
import { StatusBadge } from '@/components/shared/StatusBadge';
import type { DashboardCourseRow } from '@/features/dashboards/adminDashboardApi';

/** Build columns for the Admin Dashboard embedded Course management table. */
export const DASHBOARD_COURSE_COLUMNS: DataTableColumn<DashboardCourseRow>[] = [
  {
    key: 'course',
    header: 'Course',
    render: (row) => (
      <div className="min-w-0">
        <Link
          to={`/admin/courses/${row.id}/edit`}
          className="font-semibold text-foreground transition-colors hover:text-primary"
        >
          {row.title}
        </Link>
        <p className="mt-0.5 text-xs capitalize text-muted-foreground">
          {row.categoryName} · {row.level}
        </p>
      </div>
    ),
  },
  {
    key: 'instructor',
    header: 'Instructor',
    render: (row) => (
      <span className="whitespace-nowrap text-foreground">{row.instructorName}</span>
    ),
  },
  {
    key: 'price',
    header: 'Price',
    render: (row) =>
      row.isFree ? (
        <span className="font-medium text-success">Free</span>
      ) : (
        <span className="font-medium text-foreground">
          ${row.price.toLocaleString('en-US')}
        </span>
      ),
  },
  {
    key: 'status',
    header: 'Status',
    render: (row) => <StatusBadge status={row.status} />,
  },
  {
    key: 'enrolled',
    header: 'Enrolled',
    headerClassName: 'text-right',
    className: 'text-right font-medium text-foreground',
    render: (row) => row.enrolledCount.toLocaleString('en-US'),
  },
];
