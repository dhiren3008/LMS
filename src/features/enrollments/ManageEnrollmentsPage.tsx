import { useMemo, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { useAppSelector } from '@/app/hooks';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { FilterBar } from '@/components/shared/FilterBar';
import { Button } from '@/components/ui/button';
import { buildEnrollmentFilters } from '@/features/enrollments/enrollmentFilters';
import {
  filterEnrollmentRows,
  getEnrollmentsManagementData,
  removeEnrollment,
  type EnrollmentLedgerRow,
} from '@/features/enrollments/enrollmentsApi';
import { getEnrollmentColumns } from '@/features/enrollments/enrollmentTableColumns';
import { EnrollStudentModal } from '@/features/enrollments/EnrollStudentModal';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useDebounce } from '@/hooks/useDebounce';

const PAGE_SIZE = 7;

/** Admin Enrollments ledger showing student enrollments, assigned instructors, and payment state. */
export function ManageEnrollmentsPage() {
  const currentUser = useAppSelector((state) => state.auth.currentUser);
  const { data, loading, error, reload } = useAsyncData(
    getEnrollmentsManagementData,
    'Could not load enrollments. Make sure json-server is running on port 3001.',
  );

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [stateFilter, setStateFilter] = useState('all');
  const [courseFilter, setCourseFilter] = useState('all');
  const [instructorFilter, setInstructorFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [rowToRemove, setRowToRemove] = useState<EnrollmentLedgerRow | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const instructorsById = useMemo(
    () => new Map((data?.instructors ?? []).map((inst) => [inst.id, inst])),
    [data],
  );
  const enrolledPairs = useMemo(
    () => new Set((data?.rows ?? []).map((r) => `${r.enrollment.userId}:${r.enrollment.courseId}`)),
    [data],
  );
  const filteredRows = useMemo(
    () =>
      filterEnrollmentRows(data?.rows ?? [], {
        query: debouncedSearch,
        state: stateFilter,
        courseId: courseFilter,
        instructorId: instructorFilter,
      }),
    [data, debouncedSearch, stateFilter, courseFilter, instructorFilter],
  );

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const filters = buildEnrollmentFilters({
    stateFilter,
    courseFilter,
    instructorFilter,
    courses: data?.courseOptions ?? [],
    instructors: data?.instructors ?? [],
    onStateChange: (val) => { setStateFilter(val); setPage(1); },
    onCourseChange: (val) => { setCourseFilter(val); setPage(1); },
    onInstructorChange: (val) => { setInstructorFilter(val); setPage(1); },
  });

  const columns = getEnrollmentColumns({
    onRemove: (row) => {
      setRemoveError(null);
      setRowToRemove(row);
    },
  });

  const handleConfirmRemove = async () => {
    if (!rowToRemove) return;
    setIsRemoving(true);
    setRemoveError(null);
    try {
      await removeEnrollment(rowToRemove.enrollment.id);
      setRowToRemove(null);
      reload();
    } catch (err) {
      setRemoveError(
        err instanceof Error ? err.message : 'Failed to remove enrollment. Please try again.',
      );
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold text-foreground">Enrollment ledger</h2>
            <span className="rounded-full bg-secondary px-3 py-0.5 text-xs font-semibold text-secondary-foreground">
              {data ? `${data.activeCount} Active` : 'Enrollments'}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Student course enrollments, assigned instructors, and payment status
          </p>
        </div>

        <Button type="button" className="gap-1.5" onClick={() => setEnrollOpen(true)}>
          <UserPlus className="h-4 w-4" />
          Enroll student
        </Button>
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        searchPlaceholder="Search IDs, students, courses, instructors..."
        filters={filters}
        summary={data ? `${data.totalCount} total · ${data.completedCount} completed` : undefined}
      />

      <DataTable
        columns={columns}
        data={paginatedRows}
        keyExtractor={(row) => row.enrollment.id}
        isLoading={loading}
        error={error}
        onRetry={reload}
        emptyMessage="No enrollments match your current filters."
        pagination={{
          page: safePage,
          totalPages,
          totalItems: filteredRows.length,
          itemLabel: 'enrollments',
          onPageChange: setPage,
        }}
      />

      {enrollOpen && currentUser && (
        <EnrollStudentModal
          adminId={currentUser.id}
          students={data?.activeStudents ?? []}
          courses={data?.publishedCourses ?? []}
          instructorsById={instructorsById}
          enrolledPairs={enrolledPairs}
          onClose={() => setEnrollOpen(false)}
          onEnrolled={reload}
        />
      )}

      <ConfirmDialog
        open={rowToRemove !== null}
        title="Remove enrollment?"
        description={`Are you sure you want to unenroll "${rowToRemove?.student?.name ?? rowToRemove?.enrollment.userId ?? ''}" from "${rowToRemove?.course?.title ?? rowToRemove?.enrollment.courseId ?? ''}"?`}
        confirmLabel="Remove enrollment"
        variant="destructive"
        isLoading={isRemoving}
        error={removeError}
        onConfirm={handleConfirmRemove}
        onCancel={() => !isRemoving && setRowToRemove(null)}
      />
    </div>
  );
}
