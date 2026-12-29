import { Link } from 'react-router-dom';
import type { DataTableColumn } from '@/components/shared/DataTable';
import type { CourseReportRow } from '@/features/reports/reportsApi';

export interface ReportFilterCriteria {
    search: string;
    statusFilter: string;
    instructorFilter: string
}

/** Build columns for the Admin Reports "Course & instructor breakdown" DataTable. */

export const REPORT_TABLE_COLUMNS: DataTableColumn<CourseReportRow>[] = [
    {
        key: 'course',
        header: 'Course',
        render: (row) => (
            <div className="min-w-0">
                <Link
                    to={`/admin/courses/${row.courseId}/edit`}
                    className="block truncate font-semibold text-foreground transition-colors hover:text-primary hover:underline"
                >
                    {row.courseTitle}
                </Link>
                <p className="mt-0.5 text-xs capitalize text-muted-foreground">
                    {row.enrolledCount} enrolled · {row.courseStatus}
                </p>
            </div>
        ),
    },
    {
        key: 'instructor',
        header: 'Instructor',
        render: (row) => 
            row.instructorId ? (
                <Link 
                    to={`/admin/users/${row.instructorId}`}
                    className="whitespace-nowrap text-muted-foreground transition-colors hover:text-primary hover:underline"
                >
                    {row.instructorName}
                </Link>
            ) : (
                <span className="whitespace-nowrap text-muted-foreground">
                    {row.instructorName}
                </span>
            ),
    },
    {
        key: 'completion',
        header: 'Completion',
        headerClassName: 'text-right',
        className: 'text-right font-mono tabular-nums text-foreground',
        render: (row) => row.enrolledCount > 0 ? `${row.completionPercent}%`: '-'
    },
    {
        key: 'quizAvg',
        header: 'Quiz Avg',
        headerClassName:'text-right',
        className: 'text-right font-mono tabular-nums text-foreground',
        render: (row) => row.quizAvgPercent !== null ? `${row.quizAvgPercent}%`: '-'

    },
    {
        key: 'revenue',
        header: 'Revenue',
        headerClassName: 'text-right',
        className: 'text-right font-mono font-medium tabular-nums text-foreground',
        render: (row) =>
            row.isFree && row.revenue === 0 ? (
            <span className="font-sans font-medium text-success">Free</span>
            ) : (
            `$${row.revenue.toLocaleString('en-US')}`
        ),
    }
];

/** Filter report rows by debounced search query, course status, and instructor ID. */
export function filterReportRows(
    rows: CourseReportRow[],
    { search, statusFilter, instructorFilter }: ReportFilterCriteria,
): CourseReportRow[] {
    const query = search.trim().toLocaleLowerCase();

    return rows.filter((row) =>{
        if (statusFilter !== 'all' && row.courseStatus !== statusFilter) {
            return false
        }
        if (instructorFilter !== 'all' && row.instructorId !== instructorFilter) {
            return false
        }
        if (query) {
            const matchesCourse = row.courseTitle.toLocaleLowerCase().includes(query);
            const matchesInstructor = row.instructorName.toLocaleLowerCase().includes(query);
            if (!matchesCourse && !matchesInstructor) {
                return false;
            }
        }
        return true;
    });
}