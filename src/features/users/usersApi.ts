import { apiClient } from '@/api/client';
import { toSafeUser } from '@/features/auth/authApi';
import type { EditUserFormValues } from '@/features/users/userSchemas';
import type { Course, Enrollment, Lesson, LessonProgress, SafeUser, User } from '@/types';

export interface UsersManagementData {
  users: SafeUser[];
  totalCount: number;
  adminCount: number;
  instructorCount: number;
  studentCount: number;
  activeCount: number;
  inactiveCount: number;
}

export interface InstructorCourseSummary {
  course: Course;
  enrolledCount: number;
}

export interface StudentEnrollmentSummary {
  enrollment: Enrollment;
  course: Course | null;
  completedLessons: number;
  totalPublishedLessons: number;
  progressPercent: number;
}

export interface UserDetailsData {
  user: SafeUser;
  instructorCourses: InstructorCourseSummary[];
  studentEnrollments: StudentEnrollmentSummary[];
}

/** Fetch all users (without passwords) and compute real role/status counts from db.json. */
export async function getUsersManagementData(): Promise<UsersManagementData> {
  const response = await apiClient.get<User[]>('/users');
  const users = response.data.map(toSafeUser);

  let adminCount = 0;
  let instructorCount = 0;
  let studentCount = 0;
  let activeCount = 0;

  for (const user of users) {
    if (user.role === 'admin') adminCount += 1;
    else if (user.role === 'instructor') instructorCount += 1;
    else studentCount += 1;

    if (user.active) activeCount += 1;
  }

  return {
    users,
    totalCount: users.length,
    adminCount,
    instructorCount,
    studentCount,
    activeCount,
    inactiveCount: users.length - activeCount,
  };
}

/** Fetch a single user (without password) for editing. */
export async function getUserAccountById(userId: string): Promise<SafeUser> {
  const response = await apiClient.get<User>(`/users/${userId}`);
  return toSafeUser(response.data);
}

/** Fetch a user along with courses taught as Instructor and courses enrolled as Student. */
export async function getUserDetails(userId: string): Promise<UserDetailsData> {
  const [userRes, coursesRes, enrollmentsRes, lessonsRes, progressRes] = await Promise.all([
    apiClient.get<User>(`/users/${userId}`),
    apiClient.get<Course[]>('/courses'),
    apiClient.get<Enrollment[]>('/enrollments'),
    apiClient.get<Lesson[]>('/lessons'),
    apiClient.get<LessonProgress[]>('/lessonProgress', { params: { userId } }),
  ]);

  const user = toSafeUser(userRes.data);
  const courseMap = new Map(coursesRes.data.map((course) => [course.id, course]));

  const enrollmentCountsByCourse = new Map<string, number>();
  for (const enrollment of enrollmentsRes.data) {
    enrollmentCountsByCourse.set(
      enrollment.courseId,
      (enrollmentCountsByCourse.get(enrollment.courseId) ?? 0) + 1,
    );
  }

  const instructorCourses: InstructorCourseSummary[] = coursesRes.data
    .filter((course) => course.instructorId === user.id)
    .map((course) => ({
      course,
      enrolledCount: enrollmentCountsByCourse.get(course.id) ?? 0,
    }));

  const publishedLessonsByCourse = new Map<string, Set<string>>();
  for (const lesson of lessonsRes.data) {
    if (!lesson.published) continue;
    const set = publishedLessonsByCourse.get(lesson.courseId) ?? new Set<string>();
    set.add(lesson.id);
    publishedLessonsByCourse.set(lesson.courseId, set);
  }

  const completedLessonsByCourse = new Map<string, number>();
  for (const progress of progressRes.data) {
    if (!progress.completed) continue;
    const publishedSet = publishedLessonsByCourse.get(progress.courseId);
    if (publishedSet?.has(progress.lessonId)) {
      completedLessonsByCourse.set(
        progress.courseId,
        (completedLessonsByCourse.get(progress.courseId) ?? 0) + 1,
      );
    }
  }

  const studentEnrollments: StudentEnrollmentSummary[] = enrollmentsRes.data
    .filter((enrollment) => enrollment.userId === user.id)
    .map((enrollment) => {
      const course = courseMap.get(enrollment.courseId) ?? null;
      const totalPublishedLessons = publishedLessonsByCourse.get(enrollment.courseId)?.size ?? 0;
      const completedLessons = completedLessonsByCourse.get(enrollment.courseId) ?? 0;
      const progressPercent =
        totalPublishedLessons > 0
          ? Math.round((completedLessons / totalPublishedLessons) * 100)
          : enrollment.completedAt
            ? 100
            : 0;

      return {
        enrollment,
        course,
        completedLessons,
        totalPublishedLessons,
        progressPercent,
      };
    });

  return {
    user,
    instructorCourses,
    studentEnrollments,
  };
}

/** Update user identity, role, and active status with self-lockout and unique email guards. */
export async function updateUserAccount(
  userId: string,
  values: EditUserFormValues,
  currentAdminId?: string,
): Promise<SafeUser> {
  if (currentAdminId && userId === currentAdminId) {
    if (values.role !== 'admin') {
      throw new Error('You cannot remove your own Admin role.');
    }
    if (values.status !== 'active') {
      throw new Error('You cannot deactivate your own Admin account.');
    }
  }

  const normalizedEmail = values.email.trim().toLowerCase();
  const existingRes = await apiClient.get<User[]>('/users', {
    params: { email: normalizedEmail },
  });
  const duplicate = existingRes.data.find((u) => u.id !== userId);
  if (duplicate) {
    throw new Error('Another account already uses this email address.');
  }

  const response = await apiClient.patch<User>(`/users/${userId}`, {
    name: values.name.trim(),
    email: normalizedEmail,
    role: values.role,
    active: values.status === 'active',
  });
  return toSafeUser(response.data);
}

/** Delete a user after checking self-deletion and assigned-course integrity. */
export async function deleteUserAccount(
  userId: string,
  currentAdminId?: string,
): Promise<void> {
  if (currentAdminId && userId === currentAdminId) {
    throw new Error('You cannot delete your own Admin account.');
  }

  const assignedCoursesRes = await apiClient.get<Course[]>('/courses', {
    params: { instructorId: userId },
  });
  if (assignedCoursesRes.data.length > 0) {
    const count = assignedCoursesRes.data.length;
    throw new Error(
      `Cannot delete this user while assigned as instructor to ${count} ${count === 1 ? 'course' : 'courses'}. Reassign those courses first.`,
    );
  }

  await apiClient.delete(`/users/${userId}`);
}
