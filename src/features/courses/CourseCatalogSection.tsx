import { useCallback, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { FilterBar, type FilterConfig } from '@/components/shared/FilterBar';
import { FormAlert } from '@/components/shared/FormAlert';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { CatalogCourseCard } from '@/features/courses/CatalogCourseCard';
import {
  getStudentDashboardData,
  type StudentCourseCardItem,
} from '@/features/dashboards/studentDashboardApi';
import { enrollStudentSelf } from '@/features/enrollments/enrollmentsApi';
import { StudentCheckoutModal } from '@/features/enrollments/StudentCheckoutModal';
import { fetchNotifications } from '@/features/notifications/notificationsSlice';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useDebounce } from '@/hooks/useDebounce';

/** Published courses catalog rendered on /courses inside AppLayout. */
export function CourseCatalogSection() {
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector((state) => state.auth.currentUser);
  const userId = currentUser?.id ?? '';

  const loadCatalog = useCallback(() => getStudentDashboardData(userId), [userId]);
  const { data, loading, error, reload } = useAsyncData(
    loadCatalog,
    'Could not load courses. Make sure json-server is running on port 3001.',
  );

  const [searchValue, setSearchValue] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState('all');
  const [pricingFilter, setPricingFilter] = useState('all');
  const debouncedSearch = useDebounce(searchValue, 250);

  const [selectedItem, setSelectedItem] = useState<StudentCourseCardItem | null>(null);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const filteredCourses = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    return (data?.courses ?? []).filter((item) => {
      if (query) {
        const matchesTitle = item.course.title.toLowerCase().includes(query);
        const matchesDesc = item.course.description.toLowerCase().includes(query);
        const matchesInstructor = item.instructorName.toLowerCase().includes(query);
        if (!matchesTitle && !matchesDesc && !matchesInstructor) return false;
      }
      if (categoryFilter !== 'all' && item.parentCategoryId !== categoryFilter) {
        return false;
      }
      if (levelFilter !== 'all' && item.course.level !== levelFilter) return false;
      if (pricingFilter === 'free' && !item.course.isFree) return false;
      if (pricingFilter === 'paid' && item.course.isFree) return false;
      return true;
    });
  }, [data?.courses, debouncedSearch, categoryFilter, levelFilter, pricingFilter]);

  const filters: FilterConfig[] = [
    {
      id: 'category',
      label: 'Filter by category',
      value: categoryFilter,
      onChange: setCategoryFilter,
      options: [
        { label: 'All categories', value: 'all' },
        ...(data?.parentCategories ?? []).map((cat) => ({
          label: cat.name,
          value: cat.id,
        })),
      ],
    },
    {
      id: 'level',
      label: 'Filter by level',
      value: levelFilter,
      onChange: setLevelFilter,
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
      onChange: setPricingFilter,
      options: [
        { label: 'All pricing', value: 'all' },
        { label: 'Free', value: 'free' },
        { label: 'Paid', value: 'paid' },
      ],
    },
  ];

  const handleEnrollClick = (item: StudentCourseCardItem) => {
    setEnrollError(null);
    setSuccessMessage(null);
    setSelectedItem(item);
  };

  const handleCloseModal = () => {
    if (isEnrolling) return;
    setSelectedItem(null);
    setEnrollError(null);
  };

  const handleConfirmEnroll = async () => {
    if (!currentUser || !selectedItem || isEnrolling) return;
    setIsEnrolling(true);
    setEnrollError(null);

    try {
      await enrollStudentSelf(currentUser.id, selectedItem.course.id);
      const enrolledTitle = selectedItem.course.title;
      setSelectedItem(null);
      setSuccessMessage(`Successfully enrolled in "${enrolledTitle}".`);
      reload();
      dispatch(fetchNotifications(currentUser.id));
    } catch (err) {
      setEnrollError(
        err instanceof Error ? err.message : 'Could not complete enrollment. Please try again.',
      );
    } finally {
      setIsEnrolling(false);
    }
  };

  return (
    <div className="space-y-6">
      <FilterBar
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        searchPlaceholder="Search published courses..."
        filters={filters}
        summary={`Showing ${filteredCourses.length} published ${filteredCourses.length === 1 ? 'course' : 'courses'}`}
      />

      {successMessage && <FormAlert variant="success" message={successMessage} />}

      {loading && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <Card key={item} className="animate-pulse">
              <CardHeader>
                <div className="h-5 w-2/3 rounded bg-muted" />
                <div className="h-4 w-full rounded bg-muted" />
              </CardHeader>
              <CardContent>
                <div className="h-32 rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!loading && error && (
        <ErrorStateCard title="Connection Error" message={error} onRetry={reload} />
      )}

      {!loading && !error && filteredCourses.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
          No published courses match your current filters.
        </div>
      )}

      {!loading && !error && filteredCourses.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCourses.map((item) => (
            <CatalogCourseCard
              key={item.course.id}
              item={item}
              onEnrollClick={handleEnrollClick}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(selectedItem?.course.isFree)}
        title="Confirm Free Enrollment"
        description={`Enroll in "${selectedItem?.course.title ?? ''}" for free?`}
        confirmLabel="Enroll for free"
        isLoading={isEnrolling}
        error={enrollError}
        onConfirm={handleConfirmEnroll}
        onCancel={handleCloseModal}
      />

      <StudentCheckoutModal
        open={Boolean(selectedItem && !selectedItem.course.isFree)}
        course={selectedItem?.course ?? null}
        instructorName={selectedItem?.instructorName ?? ''}
        isSubmitting={isEnrolling}
        error={enrollError}
        onConfirm={handleConfirmEnroll}
        onClose={handleCloseModal}
      />
    </div>
  );
}
