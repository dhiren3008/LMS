import { BookOpen, GraduationCap, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { InstructorCourseSummary, StudentEnrollmentSummary } from '@/features/users/usersApi';

interface UserDetailsCoursesProps {
  instructorCourses: InstructorCourseSummary[];
  studentEnrollments: StudentEnrollmentSummary[];
}

/** Displays courses taught as an instructor and courses enrolled in as a student. */
export function UserDetailsCourses({
  instructorCourses,
  studentEnrollments,
}: UserDetailsCoursesProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Instructor Courses */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-primary" />
            Assigned Courses (Instructor)
          </CardTitle>
          <CardDescription>
            Courses where this user is assigned as the instructor.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {instructorCourses.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
              No courses assigned as instructor.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {instructorCourses.map(({ course, enrolledCount }) => (
                <li key={course.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <Link
                      to={`/admin/courses/${course.id}/edit`}
                      className="block truncate font-medium text-foreground hover:text-primary hover:underline"
                    >
                      {course.title}
                    </Link>
                    <p className="mt-0.5 flex items-center gap-2 text-xs capitalize text-muted-foreground">
                      <span>{course.level}</span>
                      <span>·</span>
                      <span>{course.isFree ? 'Free' : `$${course.price.toFixed(2)}`}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {enrolledCount} {enrolledCount === 1 ? 'student' : 'students'}
                      </span>
                    </p>
                  </div>
                  <StatusBadge status={course.status} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Student Enrollments */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-primary" />
            Enrolled Courses (Student)
          </CardTitle>
          <CardDescription>
            Courses this user has enrolled in and their current completion progress.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {studentEnrollments.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
              Not enrolled in any courses.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {studentEnrollments.map(({ enrollment, course, progressPercent }) => {
                const isCompleted = Boolean(enrollment.completedAt) || progressPercent === 100;
                return (
                  <li key={enrollment.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        {course ? (
                          <Link
                            to={`/admin/courses/${course.id}/edit`}
                            className="block truncate font-medium text-foreground hover:text-primary hover:underline"
                          >
                            {course.title}
                          </Link>
                        ) : (
                          <p className="truncate font-medium text-muted-foreground">
                            Removed course ({enrollment.courseId})
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          Enrolled {new Date(enrollment.enrolledAt).toLocaleDateString()}
                        </p>
                      </div>
                      <StatusBadge status={isCompleted ? 'completed' : 'active'} />
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      <span className="w-10 text-right text-xs font-medium text-muted-foreground">
                        {progressPercent}%
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
