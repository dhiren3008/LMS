import { useCallback, useMemo, useState } from 'react';
import { useAppSelector } from '@/app/hooks';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { ActiveQuizzesCard } from '@/features/dashboards/ActiveQuizzesCard';
import { InstructorCoursePerformance } from '@/features/dashboards/InstructorCoursePerformance';
import { InstructorDashboardHeader } from '@/features/dashboards/InstructorDashboardHeader';
import { InstructorKpiGrid } from '@/features/dashboards/InstructorKpiGrid';
import { ModuleLessonsWidget } from '@/features/dashboards/ModuleLessonsWidget';
import { PendingSubmissionsCard } from '@/features/dashboards/PendingSubmissionsCard';
import { getInstructorDashboardData } from '@/features/dashboards/instructorDashboardApi';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useDebounce } from '@/hooks/useDebounce';

/** Instructor Console Overview dashboard with live KPIs, courses, submissions, quizzes, and lessons. */
export function InstructorDashboardPage() {
  const instructorId = useAppSelector((state) => state.auth.currentUser?.id ?? '');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const fetchDashboard = useCallback(
    () => (instructorId ? getInstructorDashboardData(instructorId) : Promise.resolve(null)),
    [instructorId],
  );

  const { data, loading, error, reload } = useAsyncData(
    fetchDashboard,
    'Unable to load Instructor Dashboard metrics. Please check that the server is running and try again.',
  );

  const query = debouncedSearch.trim().toLowerCase();
  const hasSearchQuery = query.length > 0;

  const filteredCourses = useMemo(() => {
    const items = data?.courses ?? [];
    if (!query) return items;
    return items.filter(
      (item) =>
        item.course.title.toLowerCase().includes(query) ||
        item.categoryName.toLowerCase().includes(query),
    );
  }, [data?.courses, query]);

  const filteredSubmissions = useMemo(() => {
    const items = data?.pendingSubmissions ?? [];
    if (!query) return items;
    return items.filter(
      (sub) =>
        sub.studentName.toLowerCase().includes(query) ||
        sub.assignmentTitle.toLowerCase().includes(query) ||
        sub.fileName.toLowerCase().includes(query) ||
        sub.courseTitle.toLowerCase().includes(query),
    );
  }, [data?.pendingSubmissions, query]);

  const filteredQuizzes = useMemo(() => {
    const items = data?.activeQuizzes ?? [];
    if (!query) return items;
    return items.filter(
      (quiz) =>
        quiz.title.toLowerCase().includes(query) ||
        quiz.courseTitle.toLowerCase().includes(query),
    );
  }, [data?.activeQuizzes, query]);

  const filteredModules = useMemo(() => {
    const items = data?.modules ?? [];
    if (!query) return items;
    return items
      .map((mod) => ({
        ...mod,
        lessons: mod.lessons.filter(
          (lesson) =>
            lesson.title.toLowerCase().includes(query) ||
            mod.title.toLowerCase().includes(query) ||
            mod.courseTitle.toLowerCase().includes(query),
        ),
      }))
      .filter((mod) => mod.lessons.length > 0);
  }, [data?.modules, query]);

  const courseOptions = useMemo(
    () =>
      (data?.courses ?? []).map((item) => ({
        id: item.course.id,
        title: item.course.title,
        status: item.course.status,
      })),
    [data?.courses],
  );

  const firstCourseId = data?.courses[0]?.course.id;
  const addLessonPath = firstCourseId
    ? `/instructor/courses/${firstCourseId}/content`
    : '/instructor/courses';

  const scrollToSubmissions = () => {
    document.getElementById('pending-submissions')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <InstructorDashboardHeader
        assignedCoursesCount={data?.kpis.assignedCourses ?? 0}
        isLoading={loading}
        search={search}
        onSearchChange={setSearch}
        addLessonPath={addLessonPath}
      />

      {error && !loading ? (
        <ErrorStateCard
          title="Unable to Load Dashboard"
          message={error}
          onRetry={reload}
        />
      ) : (
        <div className="space-y-6">
          <InstructorKpiGrid
            kpis={data?.kpis ?? null}
            isLoading={loading}
            onPendingReviewsClick={scrollToSubmissions}
          />

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <InstructorCoursePerformance
                courses={filteredCourses}
                isLoading={loading}
                hasSearchQuery={hasSearchQuery}
              />
              <PendingSubmissionsCard
                submissions={filteredSubmissions}
                courses={courseOptions}
                instructorId={instructorId}
                isLoading={loading}
                hasSearchQuery={hasSearchQuery}
                onMutated={reload}
              />
            </div>

            <div className="space-y-6 lg:col-span-4">
              <ActiveQuizzesCard
                quizzes={filteredQuizzes}
                isLoading={loading}
                hasSearchQuery={hasSearchQuery}
              />
              <ModuleLessonsWidget
                modules={filteredModules}
                isLoading={loading}
                hasSearchQuery={hasSearchQuery}
                onMutated={reload}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
