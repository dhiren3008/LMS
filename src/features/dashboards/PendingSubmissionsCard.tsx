import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DataTable } from '@/components/shared/DataTable';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { AssignmentFormModal } from '@/features/assignments/AssignmentFormModal';
import type {
  InstructorCourseOption,
  SubmissionRow,
} from '@/features/assignments/assignmentsApi';
import { GradeSubmissionModal } from '@/features/assignments/GradeSubmissionModal';
import { getPendingSubmissionColumns } from '@/features/dashboards/pendingSubmissionColumns';

interface PendingSubmissionsCardProps {
  submissions: SubmissionRow[];
  courses: InstructorCourseOption[];
  instructorId: string;
  isLoading: boolean;
  hasSearchQuery: boolean;
  onMutated: () => void;
}

const PAGE_SIZE = 3;

/** Pending student assignment submissions table with live Create assignment & Grade modals. */
export function PendingSubmissionsCard({
  submissions,
  courses,
  instructorId,
  isLoading,
  hasSearchQuery,
  onMutated,
}: PendingSubmissionsCardProps) {
  const [page, setPage] = useState(1);
  const [assignmentModalOpen, setAssignmentModalOpen] = useState(false);
  const [gradingSubmission, setGradingSubmission] = useState<SubmissionRow | null>(null);

  const totalPages = Math.max(1, Math.ceil(submissions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = submissions.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const columns = useMemo(
    () => getPendingSubmissionColumns({ onGrade: (row) => setGradingSubmission(row) }),
    [],
  );

  return (
    <>
      <Card id="pending-submissions" className="overflow-hidden py-0">
        <CardHeader className="flex flex-wrap items-center justify-between gap-3 py-5">
          <div>
            <CardTitle className="text-base">Submissions awaiting review</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Grade uploaded student files and publish remarks
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/instructor/submissions"
              className={buttonVariants({ variant: 'ghost', size: 'sm' })}
            >
              View all
            </Link>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={courses.length === 0}
              onClick={() => setAssignmentModalOpen(true)}
            >
              Create assignment
            </Button>
          </div>
        </CardHeader>

        <DataTable
          columns={columns}
          data={paginatedRows}
          keyExtractor={(row) => row.id}
          isLoading={isLoading}
          skeletonRows={PAGE_SIZE}
          emptyMessage={
            hasSearchQuery
              ? 'No pending submissions match your search.'
              : 'All caught up — no submissions awaiting review.'
          }
          className="rounded-none border-x-0 border-b-0"
          pagination={{
            page: safePage,
            totalPages,
            totalItems: submissions.length,
            itemLabel: 'submissions',
            onPageChange: setPage,
          }}
        />
      </Card>

      <AssignmentFormModal
        open={assignmentModalOpen}
        assignment={null}
        courses={courses}
        onSaved={onMutated}
        onClose={() => setAssignmentModalOpen(false)}
      />

      <GradeSubmissionModal
        open={gradingSubmission !== null}
        submission={gradingSubmission}
        instructorId={instructorId}
        onGraded={onMutated}
        onClose={() => setGradingSubmission(null)}
      />
    </>
  );
}
