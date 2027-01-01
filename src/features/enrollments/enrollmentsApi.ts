import { apiClient } from '@/api/client';
import { toSafeUser } from '@/features/auth/authApi';
import type { EnrollStudentFormValues } from '@/features/enrollments/enrollmentSchemas';
import { generateNextId } from '@/lib/id';
import type { Course, Enrollment, Payment, SafeUser, User } from '@/types';

export type EnrollmentState = 'active' | 'completed';

export interface EnrollmentLedgerRow {
  enrollment: Enrollment;
  student: SafeUser | null;
  course: Course | null;
  instructor: SafeUser | null;
  paymentLabel: string;
  state: EnrollmentState;
}

export interface EnrollmentsManagementData {
  rows: EnrollmentLedgerRow[];
  totalCount: number;
  activeCount: number;
  completedCount: number;
  activeStudents: SafeUser[];
  publishedCourses: Course[];
  instructors: SafeUser[];
  courseOptions: Course[];
}

function formatPaymentLabel(course: Course | null, payment: Payment | undefined): string {
  if (course?.isFree) return 'Free';
  if (!payment) return 'Comp / Admin';
  if (payment.amount <= 0) return 'Comp / Free';
  return `$${payment.amount.toFixed(2)}`;
}

/** Fetch enrollments enriched with student, course, instructor, and payment info. */
export async function getEnrollmentsManagementData(): Promise<EnrollmentsManagementData> {
  const [enrollmentsRes, usersRes, coursesRes, paymentsRes] = await Promise.all([
    apiClient.get<Enrollment[]>('/enrollments'),
    apiClient.get<User[]>('/users'),
    apiClient.get<Course[]>('/courses'),
    apiClient.get<Payment[]>('/payments'),
  ]);

  const safeUsers = usersRes.data.map(toSafeUser);
  const userMap = new Map(safeUsers.map((user) => [user.id, user]));
  const courseMap = new Map(coursesRes.data.map((course) => [course.id, course]));
  const paymentByEnrollmentId = new Map(
    paymentsRes.data.map((payment) => [payment.enrollmentId, payment]),
  );

  let activeCount = 0;
  let completedCount = 0;

  const rows: EnrollmentLedgerRow[] = [...enrollmentsRes.data]
    .sort((a, b) => new Date(b.enrolledAt).getTime() - new Date(a.enrolledAt).getTime())
    .map((enrollment) => {
      const student = userMap.get(enrollment.userId) ?? null;
      const course = courseMap.get(enrollment.courseId) ?? null;
      const instructor = course ? (userMap.get(course.instructorId) ?? null) : null;
      const state: EnrollmentState = enrollment.completedAt ? 'completed' : 'active';

      if (state === 'completed') completedCount += 1;
      else activeCount += 1;

      const payment = paymentByEnrollmentId.get(enrollment.id);

      return {
        enrollment,
        student,
        course,
        instructor,
        paymentLabel: formatPaymentLabel(course, payment),
        state,
      };
    });

  const activeStudents = safeUsers
    .filter((u) => u.role === 'student' && u.active)
    .sort((a, b) => a.name.localeCompare(b.name));

  const publishedCourses = coursesRes.data
    .filter((c) => c.status === 'published')
    .sort((a, b) => a.title.localeCompare(b.title));

  const instructors = safeUsers
    .filter((u) => u.role === 'instructor')
    .sort((a, b) => a.name.localeCompare(b.name));

  const courseOptions = [...coursesRes.data].sort((a, b) => a.title.localeCompare(b.title));

  return {
    rows,
    totalCount: rows.length,
    activeCount,
    completedCount,
    activeStudents,
    publishedCourses,
    instructors,
    courseOptions,
  };
}

/** Enroll an active student into a published course with duplicate guard and db.json side-effects. */
export async function enrollStudentByAdmin(
  values: EnrollStudentFormValues,
  adminId: string,
): Promise<Enrollment> {
  const [studentRes, courseRes, existingRes] = await Promise.all([
    apiClient.get<User>(`/users/${values.userId}`),
    apiClient.get<Course>(`/courses/${values.courseId}`),
    apiClient.get<Enrollment[]>('/enrollments', {
      params: { userId: values.userId, courseId: values.courseId },
    }),
  ]);

  const student = studentRes.data;
  const course = courseRes.data;

  if (student.role !== 'student' || !student.active) {
    throw new Error('Only active student accounts can be enrolled.');
  }
  if (course.status !== 'published') {
    throw new Error('Only published courses can accept enrollments.');
  }
  if (existingRes.data.length > 0) {
    throw new Error(`${student.name} is already enrolled in "${course.title}".`);
  }

  const [enrollmentId, activityId, notificationId, paymentId] = await Promise.all([
    generateNextId('enrollments'),
    generateNextId('activities'),
    generateNextId('notifications'),
    !course.isFree ? generateNextId('payments') : Promise.resolve(null),
  ]);

  const now = new Date().toISOString();
  const enrollmentRes = await apiClient.post<Enrollment>('/enrollments', {
    id: enrollmentId,
    userId: student.id,
    courseId: course.id,
    enrolledAt: now,
    completedAt: null,
  });
  const createdEnrollment = enrollmentRes.data;

  const sideEffects: Promise<unknown>[] = [
    apiClient.post('/activities', {
      id: activityId,
      userId: adminId,
      action: 'enrolled_student',
      targetTitle: `${student.name} · ${course.title}`,
      createdAt: now,
    }),
    apiClient.post('/notifications', {
      id: notificationId,
      userId: student.id,
      type: 'enrollment',
      title: 'Course enrollment confirmed',
      message: `You have been enrolled in "${course.title}".`,
      readAt: null,
      createdAt: now,
    }),
  ];

  if (paymentId) {
    const amount = values.paymentMode === 'paid' ? course.price : 0;
    sideEffects.push(
      apiClient.post('/payments', {
        id: paymentId,
        userId: student.id,
        courseId: course.id,
        enrollmentId: createdEnrollment.id,
        amount,
        createdAt: now,
      }),
    );
  }

  await Promise.all(sideEffects);
  return createdEnrollment;
}

/** Allow an active student to self-enroll in a published course with duplicate guard. */
export async function enrollStudentSelf(
  userId: string,
  courseId: string,
): Promise<Enrollment> {
  const [studentRes, courseRes, existingRes] = await Promise.all([
    apiClient.get<User>(`/users/${userId}`),
    apiClient.get<Course>(`/courses/${courseId}`),
    apiClient.get<Enrollment[]>('/enrollments', {
      params: { userId, courseId },
    }),
  ]);

  const student = studentRes.data;
  const course = courseRes.data;

  if (student.role !== 'student' || !student.active) {
    throw new Error('Only active student accounts can enroll in courses.');
  }
  if (course.status !== 'published') {
    throw new Error('Only published courses are available for enrollment.');
  }
  if (existingRes.data.length > 0) {
    throw new Error(`You are already enrolled in "${course.title}".`);
  }

  const [enrollmentId, activityId, notificationId, paymentId] = await Promise.all([
    generateNextId('enrollments'),
    generateNextId('activities'),
    generateNextId('notifications'),
    !course.isFree ? generateNextId('payments') : Promise.resolve(null),
  ]);

  const now = new Date().toISOString();
  const enrollmentRes = await apiClient.post<Enrollment>('/enrollments', {
    id: enrollmentId,
    userId: student.id,
    courseId: course.id,
    enrolledAt: now,
    completedAt: null,
  });
  const createdEnrollment = enrollmentRes.data;

  const sideEffects: Promise<unknown>[] = [
    apiClient.post('/activities', {
      id: activityId,
      userId: student.id,
      action: 'enrolled_course',
      targetTitle: course.title,
      createdAt: now,
    }),
    apiClient.post('/notifications', {
      id: notificationId,
      userId: student.id,
      type: 'enrollment',
      title: 'Course enrollment confirmed',
      message: `You are now enrolled in "${course.title}".`,
      readAt: null,
      createdAt: now,
    }),
  ];

  if (paymentId) {
    sideEffects.push(
      apiClient.post('/payments', {
        id: paymentId,
        userId: student.id,
        courseId: course.id,
        enrollmentId: createdEnrollment.id,
        amount: course.price,
        createdAt: now,
      }),
    );
  }

  await Promise.all(sideEffects);
  return createdEnrollment;
}

/** Filter enrollment ledger rows by search query, state, course, and instructor. */
export function filterEnrollmentRows(
  rows: EnrollmentLedgerRow[],
  filters: {
    query: string;
    state: string;
    courseId: string;
    instructorId: string;
  },
): EnrollmentLedgerRow[] {
  const query = filters.query.trim().toLowerCase();

  return rows.filter((row) => {
    if (query) {
      const matchesId = row.enrollment.id.toLowerCase().includes(query);
      const matchesStudent =
        row.student?.name.toLowerCase().includes(query) ||
        row.student?.email.toLowerCase().includes(query);
      const matchesCourse = row.course?.title.toLowerCase().includes(query);
      const matchesInstructor = row.instructor?.name.toLowerCase().includes(query);
      if (!matchesId && !matchesStudent && !matchesCourse && !matchesInstructor) {
        return false;
      }
    }
    if (filters.state !== 'all' && row.state !== filters.state) return false;
    if (filters.courseId !== 'all' && row.enrollment.courseId !== filters.courseId) {
      return false;
    }
    if (
      filters.instructorId !== 'all' &&
      row.course?.instructorId !== filters.instructorId
    ) {
      return false;
    }
    return true;
  });
}

/** Remove an enrollment and clean up its linked payment records in db.json. */
export async function removeEnrollment(enrollmentId: string): Promise<void> {
  const paymentsRes = await apiClient.get<Payment[]>('/payments', {
    params: { enrollmentId },
  });

  await Promise.all([
    ...paymentsRes.data.map((payment) => apiClient.delete(`/payments/${payment.id}`)),
    apiClient.delete(`/enrollments/${enrollmentId}`),
  ]);
}
