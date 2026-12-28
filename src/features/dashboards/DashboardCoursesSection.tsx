import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DataTable } from '@/components/shared/DataTable';
import { FilterBar, type FilterConfig } from '@/components/shared/FilterBar';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import type { DashboardCourseRow } from '@/features/dashboards/adminDashboardApi';
import { DASHBOARD_COURSE_COLUMNS } from '@/features/dashboards/dashboardCourseColumns';
import { useDebounce } from '@/hooks/useDebounce';

interface DashboardCoursesSectionProps {
  courses: DashboardCourseRow[];
  isLoading: boolean;
}

const PAGE_SIZE = 3;

/** Embedded Course management preview reusing FilterBar, DataTable, and StatusBadge. */
export function DashboardCoursesSection({
  courses,
  isLoading,
}: DashboardCoursesSectionProps) {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const filteredCourses = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    return courses.filter((course) => {
      if (query && !course.title.toLowerCase().includes(query)) return false;
      if (statusFilter !== 'all' && course.status !== statusFilter) return false;
      return true;
    });
  }, [courses, debouncedSearch, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredCourses.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedCourses = filteredCourses.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const filters: FilterConfig[] = [
    {
      id: 'dashboard-course-status',
      label: 'Filter by status',
      value: statusFilter,
      onChange: (val) => {
        setStatusFilter(val);
        setPage(1);
      },
      options: [
        { label: 'All status', value: 'all' },
        { label: 'Published', value: 'published' },
        { label: 'Draft', value: 'draft' },
      ],
    },
  ];

  return (
    <Card className="overflow-hidden py-0">
      <CardHeader className="flex flex-col gap-3 py-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <CardTitle className="text-base">Course management</CardTitle>
            <Link
              to="/admin/courses"
              className="text-xs font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Manage pricing, instructor assignments, and publish status
          </p>
        </div>

        <FilterBar
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Filter by title..."
          filters={filters}
          className="border-0 bg-transparent p-0 sm:p-0"
        />
      </CardHeader>

      <DataTable
        columns={DASHBOARD_COURSE_COLUMNS}
        data={paginatedCourses}
        keyExtractor={(row) => row.id}
        isLoading={isLoading}
        skeletonRows={PAGE_SIZE}
        emptyMessage="No courses match the current filter."
        className="rounded-none border-x-0 border-b-0"
        pagination={{
          page: safePage,
          totalPages,
          totalItems: filteredCourses.length,
          itemLabel: 'courses',
          onPageChange: setPage,
        }}
      />
    </Card>
  );
}
