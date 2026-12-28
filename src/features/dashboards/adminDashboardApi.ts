import { apiClient } from '@/api/client';
import { toSafeUser } from '@/features/auth/authApi';
import { IST_TIMEZONE } from '@/lib/utils';
import type {
  Activity,
  Category,
  Course,
  Enrollment,
  Payment,
  SafeUser,
  User,
} from '@/types';

const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const istYearMonthFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: IST_TIMEZONE,
  year: 'numeric',
  month: 'numeric',
});

export interface AdminDashboardKpis {
  totalStudents: number;
  newStudentsThisMonth: number;
  totalInstructors: number;
  newInstructorsThisQuarter: number;
  totalCourses: number;
  publishedCourses: number;
  draftCourses: number;
  activeEnrollments: number;
  totalEnrollments: number;
  completedEnrollments: number;
  avgCompletionPercent: number;
  totalRevenue: number;
  revenueChangePercent: number | null;
}

export interface MonthlyAnalyticsPoint {
  month: string;
  monthIndex: number;
  totalEnrollments: number;
  completions: number;
  revenue: number;
}

export interface DashboardActivityItem {
  id: string;
  actorName: string;
  action: string;
  targetTitle: string;
  createdAt: string;
}

export interface TrackCompletionItem {
  categoryId: string;
  categoryName: string;
  totalEnrollments: number;
  completedEnrollments: number;
  completionPercent: number;
}

export interface DashboardCourseRow {
  id: string;
  title: string;
  categoryName: string;
  level: Course['level'];
  instructorName: string;
  price: number;
  isFree: boolean;
  status: Course['status'];
  enrolledCount: number;
  createdAt: string;
}

export type ChartMetricMode = 'enrollments' | 'revenue';

/** Compute the peak month summary label from monthly enrollment or revenue series. */
export function getMonthlyPeakSummary(
  data: MonthlyAnalyticsPoint[],
  mode: ChartMetricMode,
): string {
  if (data.length === 0) return 'No data available';

  const peak = data.reduce((best, current) => {
    const bestVal = mode === 'revenue' ? best.revenue : best.totalEnrollments;
    const curVal = mode === 'revenue' ? current.revenue : current.totalEnrollments;
    return curVal > bestVal ? current : best;
  });

  if (mode === 'revenue') {
    return peak.revenue > 0
      ? `${peak.month} peak: $${peak.revenue.toLocaleString('en-US')}`
      : 'No revenue recorded';
  }

  return peak.totalEnrollments > 0
    ? `${peak.month} peak: ${peak.totalEnrollments} enrollments`
    : 'No enrollments recorded';
}

export interface AdminDashboardData {
  year: number;
  kpis: AdminDashboardKpis;
  monthlyAnalytics: MonthlyAnalyticsPoint[];
  recentActivities: DashboardActivityItem[];
  trackCompletion: TrackCompletionItem[];
  courses: DashboardCourseRow[];
}

function getISTYearMonth(isoDate: string): { year: number; monthIndex: number } | null {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;

  const parts = istYearMonthFormatter.formatToParts(parsed);
  const year = Number(parts.find((p) => p.type === 'year')?.value);
  const month = Number(parts.find((p) => p.type === 'month')?.value);
  if (!year || !month) return null;

  return { year, monthIndex: month - 1 };
}

function buildMonthlyAnalytics(
  year: number,
  enrollments: Enrollment[],
  payments: Payment[],
): MonthlyAnalyticsPoint[] {
  const points: MonthlyAnalyticsPoint[] = MONTH_LABELS.map((month, monthIndex) => ({
    month,
    monthIndex,
    totalEnrollments: 0,
    completions: 0,
    revenue: 0,
  }));

  for (const enrollment of enrollments) {
    const enrolledYM = getISTYearMonth(enrollment.enrolledAt);
    if (enrolledYM && enrolledYM.year === year) {
      points[enrolledYM.monthIndex].totalEnrollments += 1;
    }

    if (enrollment.completedAt) {
      const completedYM = getISTYearMonth(enrollment.completedAt);
      if (completedYM && completedYM.year === year) {
        points[completedYM.monthIndex].completions += 1;
      }
    }
  }

  for (const payment of payments) {
    const paidYM = getISTYearMonth(payment.createdAt);
    if (paidYM && paidYM.year === year) {
      points[paidYM.monthIndex].revenue += payment.amount;
    }
  }

  return points;
}

function computeKpis(
  users: SafeUser[],
  courses: Course[],
  enrollments: Enrollment[],
  payments: Payment[],
  nowYM: { year: number; monthIndex: number },
): AdminDashboardKpis {
  let totalStudents = 0;
  let newStudentsThisMonth = 0;
  let totalInstructors = 0;
  let newInstructorsThisQuarter = 0;
  const currentQuarter = Math.floor(nowYM.monthIndex / 3);

  for (const user of users) {
    const createdYM = getISTYearMonth(user.createdAt);
    if (user.role === 'student') {
      totalStudents += 1;
      if (
        createdYM &&
        createdYM.year === nowYM.year &&
        createdYM.monthIndex === nowYM.monthIndex
      ) {
        newStudentsThisMonth += 1;
      }
    } else if (user.role === 'instructor') {
      totalInstructors += 1;
      if (
        createdYM &&
        createdYM.year === nowYM.year &&
        Math.floor(createdYM.monthIndex / 3) === currentQuarter
      ) {
        newInstructorsThisQuarter += 1;
      }
    }
  }

  const publishedCourses = courses.filter((c) => c.status === 'published').length;
  const completedEnrollments = enrollments.filter((e) => Boolean(e.completedAt)).length;
  const totalEnrollments = enrollments.length;

  const prevMonthIndex = nowYM.monthIndex === 0 ? 11 : nowYM.monthIndex - 1;
  const prevMonthYear = nowYM.monthIndex === 0 ? nowYM.year - 1 : nowYM.year;

  let totalRevenue = 0;
  let currentMonthRevenue = 0;
  let previousMonthRevenue = 0;

  for (const payment of payments) {
    totalRevenue += payment.amount;
    const paidYM = getISTYearMonth(payment.createdAt);
    if (!paidYM) continue;

    if (paidYM.year === nowYM.year && paidYM.monthIndex === nowYM.monthIndex) {
      currentMonthRevenue += payment.amount;
    } else if (paidYM.year === prevMonthYear && paidYM.monthIndex === prevMonthIndex) {
      previousMonthRevenue += payment.amount;
    }
  }

  const revenueChangePercent =
    previousMonthRevenue > 0
      ? Math.round(((currentMonthRevenue - previousMonthRevenue) / previousMonthRevenue) * 100)
      : null;

  return {
    totalStudents,
    newStudentsThisMonth,
    totalInstructors,
    newInstructorsThisQuarter,
    totalCourses: courses.length,
    publishedCourses,
    draftCourses: courses.length - publishedCourses,
    activeEnrollments: totalEnrollments - completedEnrollments,
    totalEnrollments,
    completedEnrollments,
    avgCompletionPercent:
      totalEnrollments > 0 ? Math.round((completedEnrollments / totalEnrollments) * 100) : 0,
    totalRevenue,
    revenueChangePercent,
  };
}

function buildTrackCompletion(
  categories: Category[],
  courses: Course[],
  enrollments: Enrollment[],
): TrackCompletionItem[] {
  const courseCategoryMap = new Map(courses.map((c) => [c.id, c.categoryId]));
  const statsByCategory = new Map<string, { total: number; completed: number }>();

  for (const enrollment of enrollments) {
    const categoryId = courseCategoryMap.get(enrollment.courseId);
    if (!categoryId) continue;
    const entry = statsByCategory.get(categoryId) ?? { total: 0, completed: 0 };
    entry.total += 1;
    if (enrollment.completedAt) entry.completed += 1;
    statsByCategory.set(categoryId, entry);
  }

  return categories
    .filter((cat) => cat.parentId === null)
    .map((cat) => {
      const stats = statsByCategory.get(cat.id) ?? { total: 0, completed: 0 };
      const completionPercent =
        stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
      return {
        categoryId: cat.id,
        categoryName: cat.name,
        totalEnrollments: stats.total,
        completedEnrollments: stats.completed,
        completionPercent,
      };
    })
    .sort(
      (a, b) =>
        b.completionPercent - a.completionPercent ||
        a.categoryName.localeCompare(b.categoryName),
    );
}

/** Fetch all collections needed for Admin Dashboard and compute real derived analytics. */
export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  const [usersRes, categoriesRes, coursesRes, enrollmentsRes, paymentsRes, activitiesRes] =
    await Promise.all([
      apiClient.get<User[]>('/users'),
      apiClient.get<Category[]>('/categories'),
      apiClient.get<Course[]>('/courses'),
      apiClient.get<Enrollment[]>('/enrollments'),
      apiClient.get<Payment[]>('/payments'),
      apiClient.get<Activity[]>('/activities'),
    ]);

  const safeUsers = usersRes.data.map(toSafeUser);
  const userNameMap = new Map(safeUsers.map((u) => [u.id, u.name]));
  const categoryNameMap = new Map(categoriesRes.data.map((c) => [c.id, c.name]));

  const enrolledCountByCourse = new Map<string, number>();
  for (const enrollment of enrollmentsRes.data) {
    enrolledCountByCourse.set(
      enrollment.courseId,
      (enrolledCountByCourse.get(enrollment.courseId) ?? 0) + 1,
    );
  }

  const nowYM = getISTYearMonth(new Date().toISOString()) ?? {
    year: new Date().getFullYear(),
    monthIndex: new Date().getMonth(),
  };

  const recentActivities: DashboardActivityItem[] = [...activitiesRes.data]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5)
    .map((act) => ({
      id: act.id,
      actorName: userNameMap.get(act.userId) ?? 'Platform Admin',
      action: act.action,
      targetTitle: act.targetTitle,
      createdAt: act.createdAt,
    }));

  const courses: DashboardCourseRow[] = [...coursesRes.data]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((course) => ({
      id: course.id,
      title: course.title,
      categoryName: categoryNameMap.get(course.categoryId) ?? 'Uncategorized',
      level: course.level,
      instructorName: userNameMap.get(course.instructorId) ?? 'Unassigned',
      price: course.price,
      isFree: course.isFree,
      status: course.status,
      enrolledCount: enrolledCountByCourse.get(course.id) ?? 0,
      createdAt: course.createdAt,
    }));

  return {
    year: nowYM.year,
    kpis: computeKpis(
      safeUsers,
      coursesRes.data,
      enrollmentsRes.data,
      paymentsRes.data,
      nowYM,
    ),
    monthlyAnalytics: buildMonthlyAnalytics(
      nowYM.year,
      enrollmentsRes.data,
      paymentsRes.data,
    ),
    recentActivities,
    trackCompletion: buildTrackCompletion(
      categoriesRes.data,
      coursesRes.data,
      enrollmentsRes.data,
    ),
    courses,
  };
}
