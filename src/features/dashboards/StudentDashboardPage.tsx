import { useCallback, useState } from 'react';
import { useAppSelector } from '@/app/hooks';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { FormAlert } from '@/components/shared/FormAlert';
import { Card, CardContent } from '@/components/ui/card';
import { BookmarkedLessonsCard } from '@/features/dashboards/BookmarkedLessonsCard';
import { ContinueLearningCard } from '@/features/dashboards/ContinueLearningCard';
import { CoursesForYouSection } from '@/features/dashboards/CoursesForYouSection';
import { StudentDashboardHeader } from '@/features/dashboards/StudentDashboardHeader';
import {
  getStudentDashboardData,
  toggleLessonBookmark,
  type StudentBookmarkItem,
} from '@/features/dashboards/studentDashboardApi';
import { UpcomingTasksCard } from '@/features/dashboards/UpcomingTasksCard';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useDebounce } from '@/hooks/useDebounce';

/** Student Dashboard Overview combining resume hero, courses, tasks, and bookmarks. */
export function StudentDashboardPage() {
  const currentUser = useAppSelector((state) => state.auth.currentUser);
  const userId = currentUser?.id ?? '';

  const [searchValue, setSearchValue] = useState('');
  const debouncedSearch = useDebounce(searchValue, 250);
  const [isTogglingHeroBookmark, setIsTogglingHeroBookmark] = useState(false);
  const [removingBookmarkId, setRemovingBookmarkId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadDashboard = useCallback(
    () => getStudentDashboardData(userId),
    [userId],
  );

  const { data, loading, error, reload } = useAsyncData(
    loadDashboard,
    'Could not load your learning dashboard. Please try again.',
  );

  const handleToggleHeroBookmark = async () => {
    const hero = data?.continueLearning;
    if (!hero || !userId || isTogglingHeroBookmark) return;

    setActionError(null);
    setIsTogglingHeroBookmark(true);
    try {
      await toggleLessonBookmark({
        userId,
        lessonId: hero.lessonId,
        courseId: hero.courseId,
        existingBookmarkId: hero.bookmarkId,
      });
      reload();
    } catch {
      setActionError('Could not update bookmark. Please try again.');
    } finally {
      setIsTogglingHeroBookmark(false);
    }
  };

  const handleRemoveBookmark = async (bookmark: StudentBookmarkItem) => {
    if (!userId || removingBookmarkId) return;

    setActionError(null);
    setRemovingBookmarkId(bookmark.id);
    try {
      await toggleLessonBookmark({
        userId,
        lessonId: bookmark.lessonId,
        courseId: bookmark.courseId,
        existingBookmarkId: bookmark.id,
      });
      reload();
    } catch {
      setActionError('Could not remove bookmark. Please try again.');
    } finally {
      setRemovingBookmarkId(null);
    }
  };

  return (
    <div className="space-y-6">
      <StudentDashboardHeader
        streakDays={data?.streakDays ?? 0}
        searchValue={searchValue}
        onSearchChange={setSearchValue}
      />

      <FormAlert message={actionError} variant="error" />

      {loading && (
        <div className="space-y-6">
          <Card className="animate-pulse">
            <CardContent className="h-44 py-5" />
          </Card>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <Card key={item} className="animate-pulse">
                <CardContent className="h-64" />
              </Card>
            ))}
          </div>
        </div>
      )}

      {!loading && error && (
        <ErrorStateCard
          title="Unable to Load Dashboard"
          message={error}
          onRetry={reload}
        />
      )}

      {!loading && !error && data && (
        <>
          <ContinueLearningCard
            item={data.continueLearning}
            isTogglingBookmark={isTogglingHeroBookmark}
            onToggleBookmark={handleToggleHeroBookmark}
          />

          <CoursesForYouSection
            courses={data.courses}
            parentCategories={data.parentCategories}
            searchQuery={debouncedSearch}
          />

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <UpcomingTasksCard
                tasks={data.upcomingTasks}
                searchQuery={debouncedSearch}
              />
            </div>
            <div className="lg:col-span-5">
              <BookmarkedLessonsCard
                bookmarks={data.bookmarks}
                searchQuery={debouncedSearch}
                removingId={removingBookmarkId}
                onRemoveBookmark={handleRemoveBookmark}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}