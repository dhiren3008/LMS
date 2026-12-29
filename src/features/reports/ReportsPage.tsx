import { useCallback, useMemo, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DataTable } from '@/components/shared/DataTable';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { FilterBar, type FilterConfig } from '@/components/shared/FilterBar';
import { Button, buttonVariants } from '@/components/ui/button';
import { ReportSummaryCards } from '@/features/reports/ReportSummaryCards';
import {
  REPORT_TABLE_COLUMNS,
  filterReportRows,
} from '@/features/reports/reportTableColumns';
import { getAdminReportsData } from '@/features/reports/reportsApi';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useDebounce } from '@/hooks/useDebounce';

const PAGE_SIZE = 5;
const STATIC_CSV_TOOLTIP = 'Static preview — CSV export coming soon';

/** Admin Reports & Analytics page connected to live db.json collections. */
export function ReportsPage() {
  const fetchReports = useCallback(() => getAdminReportsData(), []);
  const { data, loading, error, reload } = useAsyncData(
    fetchReports,
    'Unable to load Reports & Analytics. Please check that the server is running and try again.',
  );

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('all');
  const [instructorFilter, setInstructorFilter] = useState('all');
  const [page, setPage] = useState(1);

  const rows = useMemo(() => data?.rows ?? [], [data]);
  const instructors = useMemo(() => data?.instructors ?? [], [data]);

  const filteredRows = useMemo(
    () =>
      filterReportRows(rows, {
        search: debouncedSearch,
        statusFilter,
        instructorFilter,
      }),
    [rows, debouncedSearch, statusFilter, instructorFilter],
  );

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = filteredRows.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const filters: FilterConfig[] = [
    {
      id: 'report-course-status',
      label: 'Filter by course status',
      value: statusFilter,
      onChange: (value) => {
        setStatusFilter(value);
        setPage(1);
      },
      options: [
        { label: 'All status', value: 'all' },
        { label: 'Published', value: 'published' },
        { label: 'Draft', value: 'draft' },
      ],
    },
    {
      id: 'report-instructor',
      label: 'Filter by instructor',
      value: instructorFilter,
      onChange: (value) => {
        setInstructorFilter(value);
        setPage(1);
      },
      options: [
        { label: 'All instructors', value: 'all' },
        ...instructors.map((inst) => ({ label: inst.name, value: inst.id })),
      ],
    },
  ];

  const displayYear = data?.summary.year ?? new Date().getFullYear();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
            Academic Year {displayYear}
          </span>
          <p className="text-sm text-muted-foreground">
            Live completion, quiz, instructor, and revenue metrics across courses
          </p>
        </div>

        <Link to="/admin/courses/new" className={buttonVariants()}>
          <Plus className="h-4 w-4" />
          Create course
        </Link>
      </div>

      {error && !loading ? (
        <ErrorStateCard
          title="Unable to Load Reports"
          message={error}
          onRetry={reload}
        />
      ) : (
        <div className="space-y-6">
          <ReportSummaryCards summary={data?.summary ?? null} isLoading={loading} />

          <section aria-label="Course and instructor breakdown" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Course &amp; instructor breakdown
                </h2>
                <p className="text-xs text-muted-foreground">
                  Click a course or instructor to inspect details across Admin sections
                </p>
              </div>

              <span title={STATIC_CSV_TOOLTIP}>
                <Button type="button" size="sm" disabled>
                  <Download className="h-3.5 w-3.5" />
                  Download full CSV
                </Button>
              </span>
            </div>

            <FilterBar
              searchValue={search}
              onSearchChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              searchPlaceholder="Search course or instructor..."
              filters={filters}
              summary={`${filteredRows.length} ${filteredRows.length === 1 ? 'course' : 'courses'}`}
            />

            <DataTable
              columns={REPORT_TABLE_COLUMNS}
              data={paginatedRows}
              keyExtractor={(row) => row.courseId}
              isLoading={loading}
              skeletonRows={PAGE_SIZE}
              emptyMessage="No courses match the current filters."
              pagination={{
                page: safePage,
                totalPages,
                totalItems: filteredRows.length,
                itemLabel: 'courses',
                onPageChange: setPage,
              }}
            />
          </section>
        </div>
      )}
    </div>
  );
}
