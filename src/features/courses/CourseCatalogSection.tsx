import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { getPublishedCourses } from '@/features/courses/coursesApi';
import type { Course } from '@/types';

/** Published courses grid rendered on /courses inside AppLayout. */
export function CourseCatalogSection() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadCount((count) => count + 1);
  };

  useEffect(() => {
    let ignore = false;

    getPublishedCourses()
      .then((data) => {
        if (!ignore) {
          setCourses(data);
          setError(null);
        }
      })
      .catch(() => {
        if (!ignore) {
          setError('Could not load courses. Make sure json-server is running on port 3001.');
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [reloadCount]);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Featured Courses</h1>
        <p className="mt-1 text-muted-foreground">
          Loaded live from db.json via our shared Axios client.
        </p>
      </div>

      {loading && (
        <div className="grid gap-6 sm:grid-cols-2">
          {[1, 2].map((item) => (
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
        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle className="text-destructive">Connection Error</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardFooter>
            <Button onClick={handleRetry} variant="outline" className="gap-2">
              <RefreshCw className="h-4 w-4" />
              Retry
            </Button>
          </CardFooter>
        </Card>
      )}

      {!loading && !error && (
        <div className="grid gap-6 sm:grid-cols-2">
          {courses.map((course) => (
            <Card key={course.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="mb-2 flex items-center justify-between text-xs font-medium">
                  <span className="rounded-full bg-secondary px-2.5 py-0.5 capitalize text-secondary-foreground">
                    {course.level}
                  </span>
                  <span className="font-semibold text-primary">
                    {course.isFree ? 'Free' : `$${course.price}`}
                  </span>
                </div>
                <CardTitle>{course.title}</CardTitle>
                <CardDescription>{course.description}</CardDescription>
              </CardHeader>
              <CardFooter>
                <Button className="w-full">View Course</Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
