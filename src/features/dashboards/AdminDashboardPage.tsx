import { useCallback } from 'react';
import { BarChart3, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { buttonVariants } from '@/components/ui/button';
import { AdminKpiGrid } from '@/features/dashboards/AdminKpiGrid';
import { CompletionByTrackCard } from '@/features/dashboards/CompletionByTrackCard';
import { DashboardCoursesSection } from '@/features/dashboards/DashboardCoursesSection';
import { EnrollmentAnalyticsCard } from '@/features/dashboards/EnrollmentAnalyticsCard';
import { RecentActivitiesCard } from '@/features/dashboards/RecentActivitiesCard';
import { getAdminDashboardData } from '@/features/dashboards/adminDashboardApi';
import { useAsyncData } from '@/hooks/useAsyncData';

/** Admin Console Overview dashboard with live KPIs, analytics, activities, and courses. */
export function AdminDashboardPage() {
  const fetchDashboard = useCallback(() => getAdminDashboardData(), []);
  const { data, loading, error, reload } = useAsyncData(
    fetchDashboard,
    'Unable to load Admin Dashboard metrics. Please check that the server is running and try again.',
  );

  const displayYear = data?.year ?? new Date().getFullYear();

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
            Academic Year {displayYear}
          </span>
          <p className="text-sm text-muted-foreground">
            Live overview of students, courses, enrollments, and revenue
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/reports"
            className={buttonVariants({ variant: 'outline' })}
          >
            <BarChart3 className="h-4 w-4" />
            View reports
          </Link>
          <Link to="/admin/courses/new" className={buttonVariants()}>
            <Plus className="h-4 w-4" />
            Create course
          </Link>
        </div>
      </div>

      {error && !loading ? (
        <ErrorStateCard
          title="Unable to Load Dashboard"
          message={error}
          onRetry={reload}
        />
      ) : (
        <div className="space-y-6">
          <AdminKpiGrid kpis={data?.kpis ?? null} isLoading={loading} />

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <EnrollmentAnalyticsCard
                year={displayYear}
                data={data?.monthlyAnalytics ?? []}
                isLoading={loading}
              />
              <DashboardCoursesSection
                courses={data?.courses ?? []}
                isLoading={loading}
              />
            </div>

            <div className="space-y-6 lg:col-span-4">
              <RecentActivitiesCard
                activities={data?.recentActivities ?? []}
                isLoading={loading}
              />
              <CompletionByTrackCard
                tracks={data?.trackCompletion ?? []}
                isLoading={loading}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
