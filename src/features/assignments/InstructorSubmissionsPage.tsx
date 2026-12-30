import { useCallback, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useAppSelector } from '@/app/hooks';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { FilterBar, type FilterConfig } from '@/components/shared/FilterBar';
import { Button } from '@/components/ui/button';
import { AssignmentFormModal } from '@/features/assignments/AssignmentFormModal';
import {
  deleteAssignmentWithSubmissions,
  getInstructorAssignmentsData,
  type AssignmentRow,
  type SubmissionRow,
} from '@/features/assignments/assignmentsApi';
import { getAssignmentTableColumns } from '@/features/assignments/assignmentTableColumns';
import { GradeSubmissionModal } from '@/features/assignments/GradeSubmissionModal';
import {
  SubmissionsKpiGrid,
  type SubmissionsTab,
} from '@/features/assignments/SubmissionsKpiGrid';
import { getSubmissionTableColumns } from '@/features/assignments/submissionTableColumns';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useDebounce } from '@/hooks/useDebounce';

const PAGE_SIZE = 6;

/** Unified Instructor page for grading student submissions and managing assignments. */
export function InstructorSubmissionsPage() {
  const instructorId = useAppSelector((state) => state.auth.currentUser?.id ?? '');
  const fetchData = useCallback(
    () => (instructorId ? getInstructorAssignmentsData(instructorId) : Promise.resolve(null)),
    [instructorId],
  );
  const { data, loading, error, reload } = useAsyncData(
    fetchData,
    'Could not load assignments and submissions. Make sure json-server is running.',
  );

  const [activeTab, setActiveTab] = useState<SubmissionsTab>('submissions');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [courseFilter, setCourseFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [assignmentModalOpen, setAssignmentModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<AssignmentRow | null>(null);
  const [gradingSubmission, setGradingSubmission] = useState<SubmissionRow | null>(null);
  const [assignmentToDelete, setAssignmentToDelete] = useState<AssignmentRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const query = debouncedSearch.trim().toLowerCase();

  const filteredSubmissions = useMemo(() => {
    return (data?.submissions ?? []).filter((sub) => {
      if (courseFilter !== 'all' && sub.courseId !== courseFilter) return false;
      if (statusFilter === 'pending' && sub.marks !== null) return false;
      if (statusFilter === 'graded' && sub.marks === null) return false;
      if (statusFilter === 'late' && !sub.isLate) return false;
      if (
        query &&
        !sub.studentName.toLowerCase().includes(query) &&
        !sub.assignmentTitle.toLowerCase().includes(query) &&
        !sub.fileName.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [data?.submissions, courseFilter, statusFilter, query]);

  const filteredAssignments = useMemo(() => {
    return (data?.assignments ?? []).filter((item) => {
      if (courseFilter !== 'all' && item.courseId !== courseFilter) return false;
      if (
        query &&
        !item.title.toLowerCase().includes(query) &&
        !item.courseTitle.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [data?.assignments, courseFilter, query]);

  const activeTotal =
    activeTab === 'submissions' ? filteredSubmissions.length : filteredAssignments.length;
  const totalPages = Math.max(1, Math.ceil(activeTotal / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const filters: FilterConfig[] = [
    {
      id: 'course',
      label: 'Filter by course',
      value: courseFilter,
      onChange: (val) => {
        setCourseFilter(val);
        setPage(1);
      },
      options: [
        { label: 'All assigned courses', value: 'all' },
        ...(data?.courses ?? []).map((c) => ({ label: c.title, value: c.id })),
      ],
    },
    ...(activeTab === 'submissions'
      ? [
          {
            id: 'status',
            label: 'Filter by status',
            value: statusFilter,
            onChange: (val: string) => {
              setStatusFilter(val);
              setPage(1);
            },
            options: [
              { label: 'All submissions', value: 'all' },
              { label: 'Pending review', value: 'pending' },
              { label: 'Late submissions', value: 'late' },
              { label: 'Graded', value: 'graded' },
            ],
          },
        ]
      : []),
  ];

  const submissionColumns = useMemo(
    () => getSubmissionTableColumns({ onGrade: (row) => setGradingSubmission(row) }),
    [],
  );
  const assignmentColumns = useMemo(
    () =>
      getAssignmentTableColumns({
        onEdit: (row) => {
          setEditingAssignment(row);
          setAssignmentModalOpen(true);
        },
        onDelete: (row) => {
          setDeleteError(null);
          setAssignmentToDelete(row);
        },
      }),
    [],
  );

  const handleConfirmDelete = async () => {
    if (!assignmentToDelete || !data) return;
    setIsDeleting(true);
    setDeleteError(null);
    const childIds = data.submissions
      .filter((s) => s.assignmentId === assignmentToDelete.id)
      .map((s) => s.id);
    try {
      await deleteAssignmentWithSubmissions(assignmentToDelete.id, childIds);
      setAssignmentToDelete(null);
      reload();
    } catch {
      setDeleteError('Failed to delete assignment. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  if (error && !loading) {
    return (
      <ErrorStateCard
        title="Unable to Load Submissions"
        message={error}
        onRetry={reload}
      />
    );
  }

  const deleteCount = assignmentToDelete?.submissionCount ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-border bg-card p-1">
          {(['submissions', 'assignments'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setActiveTab(tab);
                setPage(1);
              }}
              className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-colors ${
                activeTab === tab
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab === 'submissions' ? 'Submissions Queue' : 'Assignments'}
            </button>
          ))}
        </div>

        <Button
          type="button"
          disabled={!data || data.courses.length === 0}
          onClick={() => {
            setEditingAssignment(null);
            setAssignmentModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Create assignment
        </Button>
      </div>

      <SubmissionsKpiGrid
        submissions={data?.submissions ?? []}
        assignmentCount={data?.assignments.length ?? 0}
        isLoading={loading}
        activeTab={activeTab}
        statusFilter={statusFilter}
        onSelectFilter={(tab, status) => {
          setActiveTab(tab);
          if (status) setStatusFilter(status);
          setPage(1);
        }}
      />

      <FilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder={
          activeTab === 'submissions'
            ? 'Search student, assignment, or file...'
            : 'Search assignment or course...'
        }
        filters={filters}
      />

      {activeTab === 'submissions' ? (
        <DataTable
          columns={submissionColumns}
          data={filteredSubmissions.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)}
          keyExtractor={(row) => row.id}
          isLoading={loading}
          skeletonRows={PAGE_SIZE}
          emptyMessage="No student submissions match your current filters."
          pagination={{
            page: safePage,
            totalPages,
            totalItems: filteredSubmissions.length,
            itemLabel: 'submissions',
            onPageChange: setPage,
          }}
        />
      ) : (
        <DataTable
          columns={assignmentColumns}
          data={filteredAssignments.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)}
          keyExtractor={(row) => row.id}
          isLoading={loading}
          skeletonRows={PAGE_SIZE}
          emptyMessage="No assignments yet. Click Create assignment to add one."
          pagination={{
            page: safePage,
            totalPages,
            totalItems: filteredAssignments.length,
            itemLabel: 'assignments',
            onPageChange: setPage,
          }}
        />
      )}

      <AssignmentFormModal
        open={assignmentModalOpen}
        assignment={editingAssignment}
        courses={data?.courses ?? []}
        defaultCourseId={courseFilter !== 'all' ? courseFilter : undefined}
        onSaved={reload}
        onClose={() => {
          setAssignmentModalOpen(false);
          setEditingAssignment(null);
        }}
      />

      <GradeSubmissionModal
        open={gradingSubmission !== null}
        submission={gradingSubmission}
        instructorId={instructorId}
        onGraded={reload}
        onClose={() => setGradingSubmission(null)}
      />

      <ConfirmDialog
        open={assignmentToDelete !== null}
        title="Delete assignment?"
        description={
          deleteCount > 0
            ? `Deleting "${assignmentToDelete?.title ?? ''}" will also permanently delete ${deleteCount} student submission(s).`
            : `Are you sure you want to delete "${assignmentToDelete?.title ?? ''}"?`
        }
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isDeleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => !isDeleting && setAssignmentToDelete(null)}
      />
    </div>
  );
}