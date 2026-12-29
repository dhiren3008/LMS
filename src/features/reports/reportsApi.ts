import { apiClient } from '@/api/client';
import { toSafeUser } from '@/features/auth/authApi';
import { IST_TIMEZONE } from '@/lib/utils';
import type {
  Course,
  Enrollment,
  Payment,
  Quiz,
  QuizAttempt,
  SafeUser,
  User,
} from '@/types';

export interface ReportSummaryMetrics {
  year: number;
  totalRevenue: number;
  avgCompletionPercent: number;
  avgQuizScorePercent: number | null;
  activeInstructorsCount: number;
}

export interface CourseReportRow {
  courseId: string;
  courseTitle: string;
  courseStatus: Course['status'];
  isFree: boolean;
  enrolledCount: number;
  instructorId: string | null;
  instructorName: string;
  completionPercent: number;
  quizAvgPercent: number | null;
  revenue: number;
}

export interface InstructorFilterOption {
  id: string;
  name: string;
}

export interface AdminReportsData {
  summary: ReportSummaryMetrics;
  rows: CourseReportRow[];
  instructors: InstructorFilterOption[];
}

function getCurrentISTYear(): number {
  const yearStr = new Intl.DateTimeFormat('en-US', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
  }).format(new Date());
  return Number(yearStr) || new Date().getFullYear();
}

function buildEnrollmentStatsByCourse(
  enrollments: Enrollment[],
): Map<string, { total: number; completed: number }> {
  const stats = new Map<string, { total: number; completed: number }>();

  for (const enrollment of enrollments) {
    const entry = stats.get(enrollment.courseId) ?? { total: 0, completed: 0 };
    entry.total += 1;
    if (enrollment.completedAt) {
      entry.completed += 1;
    }
    stats.set(enrollment.courseId, entry);
  }

  return stats;
}

function buildRevenueByCourse(payments: Payment[]): Map<string, number> {
  const revenueMap = new Map<string, number>();

  for (const payment of payments) {
    revenueMap.set(
      payment.courseId,
      (revenueMap.get(payment.courseId) ?? 0) + payment.amount,
    );
  }

  return revenueMap;
}

function buildQuizStatsByCourse(
  quizzes: Quiz[],
  quizAttempts: QuizAttempt[],
): {
  byCourse: Map<string, { sum: number; count: number }>;
  overallAvgPercent: number | null;
} {
  const quizCourseMap = new Map(quizzes.map((quiz) => [quiz.id, quiz.courseId]));
  const byCourse = new Map<string, { sum: number; count: number }>();
  let totalScoreSum = 0;
  let totalScoredAttempts = 0;

  for (const attempt of quizAttempts) {
    if (!attempt.submittedAt || attempt.scorePercent === null) continue;

    totalScoreSum += attempt.scorePercent;
    totalScoredAttempts += 1;

    const courseId = quizCourseMap.get(attempt.quizId);
    if (!courseId) continue;

    const entry = byCourse.get(courseId) ?? { sum: 0, count: 0 };
    entry.sum += attempt.scorePercent;
    entry.count += 1;
    byCourse.set(courseId, entry);
  }

  const overallAvgPercent =
    totalScoredAttempts > 0
      ? Number((totalScoreSum / totalScoredAttempts).toFixed(1))
      : null;

  return { byCourse, overallAvgPercent };
}

/** Fetch db.json collections and compute live report summaries + per-course breakdown. */
export async function getAdminReportsData(): Promise<AdminReportsData> {
  const [usersRes, coursesRes, enrollmentsRes, paymentsRes, quizzesRes, attemptsRes] =
    await Promise.all([
      apiClient.get<User[]>('/users'),
      apiClient.get<Course[]>('/courses'),
      apiClient.get<Enrollment[]>('/enrollments'),
      apiClient.get<Payment[]>('/payments'),
      apiClient.get<Quiz[]>('/quizzes'),
      apiClient.get<QuizAttempt[]>('/quizAttempts'),
    ]);

  const safeUsers: SafeUser[] = usersRes.data.map(toSafeUser);
  const userMap = new Map(safeUsers.map((user) => [user.id, user]));

  const enrollmentStats = buildEnrollmentStatsByCourse(enrollmentsRes.data);
  const revenueByCourse = buildRevenueByCourse(paymentsRes.data);
  const quizStats = buildQuizStatsByCourse(quizzesRes.data, attemptsRes.data);

  const rows: CourseReportRow[] = coursesRes.data
    .map((course) => {
      const instructor = userMap.get(course.instructorId);
      const enrollEntry = enrollmentStats.get(course.id) ?? { total: 0, completed: 0 };
      const quizEntry = quizStats.byCourse.get(course.id);

      const completionPercent =
        enrollEntry.total > 0
          ? Number(((enrollEntry.completed / enrollEntry.total) * 100).toFixed(1))
          : 0;

      const quizAvgPercent =
        quizEntry && quizEntry.count > 0
          ? Number((quizEntry.sum / quizEntry.count).toFixed(1))
          : null;

      return {
        courseId: course.id,
        courseTitle: course.title,
        courseStatus: course.status,
        isFree: course.isFree,
        enrolledCount: enrollEntry.total,
        instructorId: instructor ? instructor.id : null,
        instructorName: instructor ? instructor.name : 'Unassigned',
        completionPercent,
        quizAvgPercent,
        revenue: revenueByCourse.get(course.id) ?? 0,
      };
    })
    .sort((a, b) => b.revenue - a.revenue || a.courseTitle.localeCompare(b.courseTitle));

  const totalEnrollments = enrollmentsRes.data.length;
  const completedEnrollments = enrollmentsRes.data.filter((e) => Boolean(e.completedAt)).length;
  const totalRevenue = paymentsRes.data.reduce((sum, p) => sum + p.amount, 0);
  const activeInstructorsCount = safeUsers.filter(
    (user) => user.role === 'instructor' && user.active,
  ).length;

  const instructors: InstructorFilterOption[] = safeUsers
    .filter((user) => user.role === 'instructor')
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((user) => ({ id: user.id, name: user.name }));

  return {
    summary: {
      year: getCurrentISTYear(),
      totalRevenue,
      avgCompletionPercent:
        totalEnrollments > 0
          ? Number(((completedEnrollments / totalEnrollments) * 100).toFixed(1))
          : 0,
      avgQuizScorePercent: quizStats.overallAvgPercent,
      activeInstructorsCount,
    },
    rows,
    instructors,
  };
}
