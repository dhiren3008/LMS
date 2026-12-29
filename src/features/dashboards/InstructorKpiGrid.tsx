import { BookOpen, CheckCircle2, FileClock, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { StatCard } from '@/components/shared/StatCard';
import type { InstructorDashboardKpis } from '@/features/dashboards/instructorDashboardApi';

interface InstructorKpiGridProps {
  kpis: InstructorDashboardKpis | null;
  isLoading: boolean;
  onPendingReviewsClick?: () => void;
}

/** Four KPI stat cards for the Instructor Dashboard overview. */
export function InstructorKpiGrid({
  kpis,
  isLoading,
  onPendingReviewsClick,
}: InstructorKpiGridProps) {
  const navigate = useNavigate();

  const passRateValue =
    kpis && kpis.avgQuizPassRate !== null ? `${kpis.avgQuizPassRate}%` : '—';

  const passRateSubtitle = kpis
    ? kpis.avgPassThreshold !== null
      ? `Passing threshold: ${kpis.avgPassThreshold}%`
      : 'No quizzes created yet'
    : undefined;

  return (
    <section
      aria-label="Instructor KPIs"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <StatCard
        title="Assigned courses"
        value={kpis ? kpis.assignedCourses.toLocaleString('en-US') : 0}
        icon={BookOpen}
        subtitle={
          kpis
            ? `${kpis.publishedCourses} published · ${kpis.draftCourses} draft`
            : undefined
        }
        isLoading={isLoading}
        onClick={() => navigate('/instructor/courses')}
      />

      <StatCard
        title="Enrolled students"
        value={kpis ? kpis.enrolledStudents.toLocaleString('en-US') : 0}
        icon={Users}
        iconClassName="bg-secondary text-secondary-foreground"
        subtitle={
          kpis ? `+${kpis.newEnrollmentsThisWeek} this week` : undefined
        }
        isLoading={isLoading}
      />

      <StatCard
        title="Avg. quiz pass rate"
        value={passRateValue}
        icon={CheckCircle2}
        iconClassName="bg-success/10 text-success"
        subtitle={passRateSubtitle}
        isLoading={isLoading}
      />

      <StatCard
        title="Pending reviews"
        value={kpis ? kpis.pendingReviews.toLocaleString('en-US') : 0}
        icon={FileClock}
        iconClassName="bg-warning/15 text-warning"
        subtitle={
          kpis ? `${kpis.latePendingReviews} marked late` : undefined
        }
        isLoading={isLoading}
        onClick={onPendingReviewsClick}
      />
    </section>
  );
}