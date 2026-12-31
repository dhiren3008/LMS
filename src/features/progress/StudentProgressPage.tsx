import { useCallback, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useAppSelector } from '@/app/hooks';
import { DataTable } from '@/components/shared/DataTable';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { FilterBar, type FilterConfig } from '@/components/shared/FilterBar';
import { Button } from '@/components/ui/button';
import {
  getInstructorStudentProgress,
  type StudentProgressRow,
} from '@/features/progress/studentProgressApi';
import { getStudentProgressColumns } from '@/features/progress/studentProgressColumns';
import { StudentProgressDetailModal } from '@/features/progress/StudentProgressDetailModal';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useDebounce } from '@/hooks/useDebounce';

const PAGE_SIZE = 6;

/** Instructor page tracking enrolled students' lesson completion, quiz averages, and status. */
export function StudentProgressPage() {
  const instructorId = useAppSelector((state) => state.auth.currentUser?.id ?? '');
  const fetchProgress = useCallback(
    () => (instructorId ? getInstructorStudentProgress(instructorId) : Promise.resolve(null)),
    [instructorId],
  );
  const { data, loading, error, reload } = useAsyncData(
    fetchProgress,
    'Could not load student progress. Make sure json-server is running.',
  );

  const [courseFilter, setCourseFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(1);
  const [selectedRow, setSelectedRow] = useState<StudentProgressRow | null>(null);

  const query = debouncedSearch.trim().toLowerCase();
  const hasActiveFilters = courseFilter !== 'all' || statusFilter !== 'all' || query.length > 0;

  const filteredRows = useMemo(() => {
    return (data?.rows ?? []).filter((row) => {
      if (courseFilter !== 'all' && row.courseId !== courseFilter) return false;
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (
        query &&
        !row.studentName.toLowerCase().includes(query) &&
        !row.studentEmail.toLowerCase().includes(query) &&
        !row.courseTitle.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [data?.rows, courseFilter, statusFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const columns = useMemo(
    () =>
      getStudentProgressColumns({
        showCourse: courseFilter === 'all',
        onViewDetails: setSelectedRow,
      }),
    [courseFilter],
  );

  const filters: FilterConfig[] = [
    {
      id: 'course',
      label: 'Filter by course',
      value: courseFilter,
      onChange: (value) => {
        setCourseFilter(value);
        setPage(1);
      },
      options: [
        { label: 'All assigned courses', value: 'all' },
        ...(data?.courses ?? []).map((course) => ({ label: course.title, value: course.id })),
      ],
    },
    {
      id: 'status',
      label: 'Filter by status',
      value: statusFilter,
      onChange: (value) => {
        setStatusFilter(value);
        setPage(1);
      },
      options: [
        { label: 'All statuses', value: 'all' },
        { label: 'Needs attention', value: 'needs_attention' },
        { label: 'On track', value: 'on_track' },
        { label: 'Completed', value: 'completed' },
      ],
    },
  ];

  const totalEnrolled = data?.rows.length ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            {loading ? 'Loading...' : `${totalEnrolled} Enrolled`}
          </span>
          <p className="text-sm text-muted-foreground">
            Monitor lesson completion, quiz averages, and recent activity across your courses.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled
          title="CSV export coming in Phase 6"
        >
          <Download className="h-4 w-4" />
          Export progress CSV
        </Button>
      </div>

      {error && !loading ? (
        <ErrorStateCard
          title="Unable to Load Student Progress"
          message={error}
          onRetry={reload}
        />
      ) : (
        <>
          <FilterBar
            searchValue={search}
            onSearchChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            searchPlaceholder="Filter student..."
            filters={filters}
            summary={`${filteredRows.length} ${filteredRows.length === 1 ? 'student' : 'students'}`}
          />

          <DataTable
            columns={columns}
            data={pageRows}
            keyExtractor={(row) => row.enrollmentId}
            isLoading={loading}
            emptyMessage={
              hasActiveFilters
                ? 'No students match your selected filters.'
                : 'No students are enrolled in your courses yet.'
            }
            pagination={{
              page: safePage,
              totalPages,
              totalItems: filteredRows.length,
              itemLabel: 'enrollments',
              onPageChange: setPage,
            }}
          />
        </>
      )}

      <StudentProgressDetailModal row={selectedRow} onClose={() => setSelectedRow(null)} />
    </div>
  );
}
