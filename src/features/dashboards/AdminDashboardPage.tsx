import { StarterDashboard } from '@/features/dashboards/StarterDashboard';

export function AdminDashboardPage() {
  return (
    <StarterDashboard
      title="Admin Dashboard"
      description="Manage platform users, courses, categories, and reports."
      upcomingNote="Course management, user tables, and analytics charts will be added in Phases 3 and 6."
    />
  );
}
