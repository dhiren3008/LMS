import { AlertTriangle, CheckCircle2, ClipboardList, Clock } from 'lucide-react';
import { StatCard } from '@/components/shared/StatCard';
import type { SubmissionRow } from '@/features/assignments/assignmentsApi';

export type SubmissionsTab = 'submissions' | 'assignments';

interface SubmissionsKpiGridProps {
  submissions: SubmissionRow[];
  assignmentCount: number;
  isLoading: boolean;
  activeTab: SubmissionsTab;
  statusFilter: string;
  onSelectFilter: (tab: SubmissionsTab, status?: string) => void;
}

/** Clickable KPI cards for pending, late, graded submissions, and total assignments. */
export function SubmissionsKpiGrid({
  submissions,
  assignmentCount,
  isLoading,
  activeTab,
  statusFilter,
  onSelectFilter,
}: SubmissionsKpiGridProps) {
  const pendingCount = submissions.filter((s) => s.marks === null).length;
  const latePendingCount = submissions.filter((s) => s.marks === null && s.isLate).length;
  const gradedCount = submissions.filter((s) => s.marks !== null).length;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        title="Pending review"
        value={pendingCount}
        subtitle="Awaiting marks & remarks"
        icon={Clock}
        isLoading={isLoading}
        active={activeTab === 'submissions' && statusFilter === 'pending'}
        onClick={() => onSelectFilter('submissions', 'pending')}
      />
      <StatCard
        title="Late pending"
        value={latePendingCount}
        subtitle="Submitted past deadline"
        icon={AlertTriangle}
        iconClassName="bg-warning/15 text-foreground"
        isLoading={isLoading}
        active={activeTab === 'submissions' && statusFilter === 'late'}
        onClick={() => onSelectFilter('submissions', 'late')}
      />
      <StatCard
        title="Graded"
        value={gradedCount}
        subtitle="Marks published"
        icon={CheckCircle2}
        iconClassName="bg-success/15 text-success"
        isLoading={isLoading}
        active={activeTab === 'submissions' && statusFilter === 'graded'}
        onClick={() => onSelectFilter('submissions', 'graded')}
      />
      <StatCard
        title="Assignments"
        value={assignmentCount}
        subtitle="Across assigned courses"
        icon={ClipboardList}
        isLoading={isLoading}
        active={activeTab === 'assignments'}
        onClick={() => onSelectFilter('assignments')}
      />
    </div>
  );
}