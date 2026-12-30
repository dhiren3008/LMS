import { useState } from 'react';
import { DataTable } from '@/components/shared/DataTable';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import type { PendingSubmissionRow } from '@/features/dashboards/instructorDashboardApi';
import { PENDING_SUBMISSION_COLUMNS } from '@/features/dashboards/pendingSubmissionColumns';

interface PendingSubmissionsCardProps {
  submissions: PendingSubmissionRow[];
  isLoading: boolean;
  hasSearchQuery: boolean;
}

const PAGE_SIZE = 3;

/** Pending student assignment submissions table awaiting instructor review. */
export function PendingSubmissionsCard({
  submissions,
  isLoading,
  hasSearchQuery,
}: PendingSubmissionsCardProps) {
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(submissions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = submissions.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  return (
    <Card id="pending-submissions" className="overflow-hidden py-0">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3 py-5">
        <div>
          <CardTitle className="text-base">Submissions awaiting review</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Grade uploaded student files and publish remarks
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled
          title="Assignment builder coming next"
        >
          Create assignment
        </Button>
      </CardHeader>

      <DataTable
        columns={PENDING_SUBMISSION_COLUMNS}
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
  );
}
