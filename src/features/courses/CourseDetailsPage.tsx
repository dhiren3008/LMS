import { useCallback, useState } from 'react';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { FormAlert } from '@/components/shared/FormAlert';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getStudentCourseDetails } from '@/features/courses/courseDetailsApi';
import { CourseSyllabusCard } from '@/features/courses/CourseSyllabusCard';
import { LessonPreviewModal } from '@/features/courses/LessonPreviewModal';
import { enrollStudentSelf } from '@/features/enrollments/enrollmentsApi';
import { StudentCheckoutModal } from '@/features/enrollments/StudentCheckoutModal';
import { fetchNotifications } from '@/features/notifications/notificationsSlice';
import { useAsyncData } from '@/hooks/useAsyncData';
import type { Lesson } from '@/types';

/** Student Course Details & Syllabus page (/courses/:courseId). */
export function CourseDetailsPage() {
  const { courseId = '' } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector((state) => state.auth.currentUser);
  const userId = currentUser?.id ?? '';

  const loadDetails = useCallback(
    () => getStudentCourseDetails(courseId, userId),
    [courseId, userId],
  );
  const { data, loading, error, reload } = useAsyncData(
    loadDetails,
    'Could not load course details. Please try again.',
  );

  const [previewLesson, setPreviewLesson] = useState<Lesson | null>(null);
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleOpenEnroll = () => {
    setEnrollError(null);
    setSuccessMessage(null);
    setEnrollModalOpen(true);
  };

  const handleCloseEnroll = () => {
    if (isEnrolling) return;
    setEnrollModalOpen(false);
    setEnrollError(null);
  };

  const handleConfirmEnroll = async () => {
    if (!currentUser || !data || isEnrolling) return;
    setIsEnrolling(true);
    setEnrollError(null);

    try {
      await enrollStudentSelf(currentUser.id, data.course.id);
      setEnrollModalOpen(false);
      setSuccessMessage(`Successfully enrolled in "${data.course.title}".`);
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

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-5 w-36 animate-pulse rounded bg-muted" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-80 animate-pulse rounded-xl bg-muted lg:col-span-8" />
          <div className="h-72 animate-pulse rounded-xl bg-muted lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <ErrorStateCard
        title="Course Unavailable"
        message={error ?? 'This course could not be found.'}
        onRetry={reload}
        onBack={() => navigate('/courses')}
        backLabel="Back to catalog"
      />
    );
  }

  const { course, categoryName, instructor, syllabus, totalLessonCount, freePreviewCount } = data;
  const priceLabel = course.isFree ? 'Free' : `$${course.price.toFixed(2)}`;

  return (
    <div className="space-y-6">
      <Link
        to="/courses"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to catalog
      </Link>

      {successMessage && <FormAlert variant="success" message={successMessage} />}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardContent className="space-y-4 p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium capitalize text-secondary-foreground">
                  {categoryName} · {course.level}
                </span>
                {data.isCompleted && <StatusBadge status="completed" />}
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">{course.title}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{course.description}</p>
              <div className="flex flex-wrap items-center gap-4 border-t border-border pt-4 text-xs text-muted-foreground">
                {instructor && (
                  <div className="flex items-center gap-2">
                    <UserAvatar name={instructor.name} src={instructor.avatar} size="sm" />
                    <span className="font-medium text-foreground">{instructor.name}</span>
                  </div>
                )}
                <span>{syllabus.length} {syllabus.length === 1 ? 'module' : 'modules'}</span>
                <span>{totalLessonCount} {totalLessonCount === 1 ? 'lesson' : 'lessons'}</span>
                {freePreviewCount > 0 && <span>{freePreviewCount} free preview</span>}
              </div>
            </CardContent>
          </Card>

          <CourseSyllabusCard
            syllabus={syllabus}
            isEnrolled={data.isEnrolled}
            completedLessonIds={data.completedLessonIds}
            onPreviewLesson={setPreviewLesson}
          />
        </div>

        <div className="lg:col-span-4">
          <Card className="overflow-hidden pt-0 lg:sticky lg:top-6">
            <div className="relative aspect-video w-full overflow-hidden border-b border-border bg-muted">
              {course.thumbnail ? (
                <img src={course.thumbnail} alt={course.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                  <BookOpen className="h-10 w-10" />
                </div>
              )}
            </div>
            <CardContent className="space-y-4 p-5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-muted-foreground">Course access</span>
                <span className={`text-xl font-bold ${course.isFree ? 'text-success' : 'text-foreground'}`}>
                  {priceLabel}
                </span>
              </div>

              {data.isEnrolled ? (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-success">
                        {data.isCompleted ? 'Completed' : 'Enrolled'}
                      </span>
                      <span className="text-muted-foreground">{data.progressPercent}% complete</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${data.progressPercent}%` }}
                      />
                    </div>
                  </div>
                  <Button type="button" className="w-full" disabled title="Learning player coming next">
                    {data.progressPercent > 0 ? 'Continue' : 'Open course'}
                  </Button>
                </div>
              ) : (
                <Button type="button" className="w-full" onClick={handleOpenEnroll}>
                  Enroll now
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <LessonPreviewModal lesson={previewLesson} onClose={() => setPreviewLesson(null)} />

      <ConfirmDialog
        open={enrollModalOpen && course.isFree}
        title="Confirm Free Enrollment"
        description={`Enroll in "${course.title}" for free?`}
        confirmLabel="Enroll for free"
        isLoading={isEnrolling}
        error={enrollError}
        onConfirm={handleConfirmEnroll}
        onCancel={handleCloseEnroll}
      />

      <StudentCheckoutModal
        open={enrollModalOpen && !course.isFree}
        course={course}
        instructorName={instructor?.name ?? 'Instructor'}
        isSubmitting={isEnrolling}
        error={enrollError}
        onConfirm={handleConfirmEnroll}
        onClose={handleCloseEnroll}
      />
    </div>
  );
}
