import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { FilterBar, type FilterConfig } from '@/components/shared/FilterBar';
import { Button } from '@/components/ui/button';
import {
  deleteCourse,
  getCourseManagementData,
  type CourseManagementRow,
} from '@/features/courses/coursesApi';
import { getCourseManagementColumns } from '@/features/courses/courseTableColumns';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useDebounce } from '@/hooks/useDebounce';

const PAGE_SIZE = 7;

/** Admin & Instructor Course Management view with search, filters, pagination, and role scoping. */
export function ManageCoursesPage() {
  const navigate = useNavigate();
  const currentUser = useAppSelector((state) => state.auth.currentUser);
  const isAdmin = currentUser?.role === 'admin';
  const basePath = isAdmin ? '/admin/courses' : '/instructor/courses';

  const { data, loading, error, reload } = useAsyncData(
    getCourseManagementData,
    'Could not load courses. Make sure json-server is running on port 3001.',
  );

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState('all');
  const [pricingFilter, setPricingFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [courseToDelete, setCourseToDelete] = useState<CourseManagementRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const scopedRows = useMemo(() => {
    if (!data) return [];
    return isAdmin
      ? data.rows
      : data.rows.filter((course) => course.instructorId === currentUser?.id);
  }, [data, isAdmin, currentUser?.id]);

  const publishedCount = scopedRows.filter((c) => c.status === 'published').length;
  const draftCount = scopedRows.length - publishedCount;

  const filteredRows = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();

    return scopedRows.filter((course) => {
      if (query && !course.title.toLowerCase().includes(query)) return false;
      if (categoryFilter !== 'all' && course.categoryId !== categoryFilter) return false;
      if (levelFilter !== 'all' && course.level !== levelFilter) return false;
      if (pricingFilter === 'free' && !course.isFree) return false;
      if (pricingFilter === 'paid' && course.isFree) return false;
      return true;
    });
  }, [scopedRows, debouncedSearch, categoryFilter, levelFilter, pricingFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const filters: FilterConfig[] = [
    {
      id: 'category',
      label: 'Filter by category',
      value: categoryFilter,
      onChange: (val) => {
        setCategoryFilter(val);
        setPage(1);
      },
      options: [
        { label: 'All categories', value: 'all' },
        ...(data?.categories ?? []).map((cat) => ({ label: cat.name, value: cat.id })),
      ],
    },
    {
      id: 'level',
      label: 'Filter by level',
      value: levelFilter,
      onChange: (val) => {
        setLevelFilter(val);
        setPage(1);
      },
      options: [
        { label: 'All levels', value: 'all' },
        { label: 'Beginner', value: 'beginner' },
        { label: 'Intermediate', value: 'intermediate' },
        { label: 'Advanced', value: 'advanced' },
      ],
    },
    {
      id: 'pricing',
      label: 'Filter by pricing',
      value: pricingFilter,
      onChange: (val) => {
        setPricingFilter(val);
        setPage(1);
      },
      options: [
        { label: 'Free & Paid', value: 'all' },
        { label: 'Free only', value: 'free' },
        { label: 'Paid only', value: 'paid' },
      ],
    },
  ];

  const columns = getCourseManagementColumns({
    onManageContent: (course) => navigate(`${basePath}/${course.id}/content`),
    onEdit: isAdmin ? (course) => navigate(`/admin/courses/${course.id}/edit`) : undefined,
    onDelete: isAdmin
      ? (course) => {
          setDeleteError(null);
          setCourseToDelete(course);
        }
      : undefined,
  });

  const handleConfirmDelete = async () => {
    if (!courseToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteCourse(courseToDelete.id);
      setCourseToDelete(null);
      reload();
    } catch {
      setDeleteError('Failed to delete course. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
          {data ? `${scopedRows.length} ${isAdmin ? 'Total' : 'Assigned'} Courses` : 'Courses'}
        </span>

        {isAdmin && (
          <Button type="button" className="gap-1.5" onClick={() => navigate('/admin/courses/new')}>
            <Plus className="h-4 w-4" />
            Create course
          </Button>
        )}
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Filter by title..."
        filters={filters}
        summary={data ? `${publishedCount} published · ${draftCount} drafts` : undefined}
      />

      <DataTable
        columns={columns}
        data={paginatedRows}
        keyExtractor={(row) => row.id}
        isLoading={loading}
        error={error}
        onRetry={reload}
        emptyMessage="No courses match your current filters."
        pagination={{
          page: safePage,
          totalPages,
          totalItems: filteredRows.length,
          itemLabel: 'courses',
          onPageChange: setPage,
        }}
      />

      <ConfirmDialog
        open={courseToDelete !== null}
        title="Delete course?"
        description={`Are you sure you want to delete "${courseToDelete?.title ?? ''}"? This cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isDeleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => !isDeleting && setCourseToDelete(null)}
      />
    </div>
  );
}
