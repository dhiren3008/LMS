import { BookOpen, GraduationCap, TrendingUp, Users, Wallet } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { StatCard } from '@/components/shared/StatCard';
import type { AdminDashboardKpis } from '@/features/dashboards/adminDashboardApi';

interface AdminKpiGridProps {
  kpis: AdminDashboardKpis | null;
  isLoading: boolean;
}

function formatRevenueSubtitle(kpis: AdminDashboardKpis | null): string | undefined {
  if (!kpis) return undefined;
  if (kpis.revenueChangePercent !== null) {
    const sign = kpis.revenueChangePercent >= 0 ? '+' : '';
    return `${sign}${kpis.revenueChangePercent}% vs last month`;
  }
  return `${kpis.completedEnrollments} completed total`;
}

/** Five clickable KPI stat cards for the Admin Dashboard overview. */
export function AdminKpiGrid({ kpis, isLoading }: AdminKpiGridProps) {
  const navigate = useNavigate();

  return (
    <section aria-label="Platform KPIs" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <StatCard
        title="Total students"
        value={kpis ? kpis.totalStudents.toLocaleString('en-US') : 0}
        icon={Users}
        subtitle={kpis ? `+${kpis.newStudentsThisMonth} this month` : undefined}
        isLoading={isLoading}
        onClick={() => navigate('/admin/users')}
      />

      <StatCard
        title="Total instructors"
        value={kpis ? kpis.totalInstructors.toLocaleString('en-US') : 0}
        icon={GraduationCap}
        iconClassName="bg-secondary text-secondary-foreground"
        subtitle={kpis ? `${kpis.newInstructorsThisQuarter} new this quarter` : undefined}
        isLoading={isLoading}
        onClick={() => navigate('/admin/users')}
      />

      <StatCard
        title="Total courses"
        value={kpis ? kpis.totalCourses.toLocaleString('en-US') : 0}
        icon={BookOpen}
        subtitle={
          kpis ? `${kpis.publishedCourses} published · ${kpis.draftCourses} draft` : undefined
        }
        isLoading={isLoading}
        onClick={() => navigate('/admin/courses')}
      />

      <StatCard
        title="Active enrollments"
        value={kpis ? kpis.activeEnrollments.toLocaleString('en-US') : 0}
        icon={TrendingUp}
        iconClassName="bg-success/10 text-success"
        subtitle={kpis ? `${kpis.avgCompletionPercent}% avg completion` : undefined}
        isLoading={isLoading}
        onClick={() => navigate('/admin/enrollments')}
      />

      <StatCard
        title="Total revenue"
        value={kpis ? `$${kpis.totalRevenue.toLocaleString('en-US')}` : '$0'}
        icon={Wallet}
        iconClassName="bg-warning/15 text-warning"
        subtitle={formatRevenueSubtitle(kpis)}
        isLoading={isLoading}
        onClick={() => navigate('/admin/enrollments')}
      />
    </section>
  );
}
