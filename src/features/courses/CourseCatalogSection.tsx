import { CourseCard } from '@/components/shared/CourseCard';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { getPublishedCourses } from '@/features/courses/coursesApi';
import { useAsyncData } from '@/hooks/useAsyncData';

/** Published courses grid rendered on /courses inside AppLayout. */
export function CourseCatalogSection() {
  const {
    data: courses,
    loading,
    error,
    reload,
  } = useAsyncData(
    getPublishedCourses,
    'Could not load courses. Make sure json-server is running on port 3001.',
  );

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight">Featured Courses</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Browse published courses and start learning at your own pace.
        </p>
      </div>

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

      {!loading && !error && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {(courses ?? []).map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  );
}
