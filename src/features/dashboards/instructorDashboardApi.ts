import { apiClient } from '@/api/client';
import { toSafeUser } from '@/features/auth/authApi';
import type {
  Assignment,
  Category,
  Course,
  Enrollment,
  Lesson,
  LessonProgress,
  Module,
  Question,
  Quiz,
  QuizAttempt,
  SafeUser,
  Submission,
  User,
} from '@/types';

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export interface InstructorDashboardKpis {
  assignedCourses: number;
  publishedCourses: number;
  draftCourses: number;
  enrolledStudents: number;
  newEnrollmentsThisWeek: number;
  avgQuizPassRate: number | null;
  avgPassThreshold: number | null;
  pendingReviews: number;
  latePendingReviews: number;
}

export interface InstructorCoursePerformanceItem {
  course: Course;
  categoryName: string;
  studentCount: number;
  moduleCount: number;
  lessonCount: number;
  quizCount: number;
  assignmentCount: number;
  avgCompletionPercent: number;
}

export interface PendingSubmissionRow {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  courseId: string;
  courseTitle: string;
  studentId: string;
  studentName: string;
  fileName: string;
  fileSize: number;
  isLate: boolean;
  submittedAt: string;
}

export interface ActiveQuizItem {
  id: string;
  courseId: string;
  courseTitle: string;
  title: string;
  timeLimitMinutes: number;
  passPercent: number;
  questionCount: number;
  attemptCount: number;
}

export interface InstructorModuleOption {
  id: string;
  courseId: string;
  courseTitle: string;
  title: string;
  position: number;
  lessons: Lesson[];
}

export interface InstructorDashboardData {
  kpis: InstructorDashboardKpis;
  courses: InstructorCoursePerformanceItem[];
  pendingSubmissions: PendingSubmissionRow[];
  activeQuizzes: ActiveQuizItem[];
  modules: InstructorModuleOption[];
}

function computeCourseAvgCompletion(
  courseEnrollments: Enrollment[],
  publishedLessonIds: Set<string>,
  completedByStudent: Map<string, Set<string>>,
): number {
  if (courseEnrollments.length === 0) return 0;

  let totalPercent = 0;
  for (const enrollment of courseEnrollments) {
    if (publishedLessonIds.size === 0) {
      totalPercent += enrollment.completedAt ? 100 : 0;
      continue;
    }

    const completedSet = completedByStudent.get(enrollment.userId);
    let completedCount = 0;
    if (completedSet) {
      for (const lessonId of publishedLessonIds) {
        if (completedSet.has(lessonId)) completedCount += 1;
      }
    }
    totalPercent += (completedCount / publishedLessonIds.size) * 100;
  }

  return Math.round(totalPercent / courseEnrollments.length);
}

function computeQuizStats(
  instructorQuizzes: Quiz[],
  quizAttempts: QuizAttempt[],
): {
  avgQuizPassRate: number | null;
  avgPassThreshold: number | null;
  attemptsByQuizId: Map<string, number>;
} {
  const quizIds = new Set(instructorQuizzes.map((q) => q.id));
  const attemptsByQuizId = new Map<string, number>();

  let submittedCount = 0;
  let passedCount = 0;

  for (const attempt of quizAttempts) {
    if (!quizIds.has(attempt.quizId) || !attempt.submittedAt) continue;

    attemptsByQuizId.set(
      attempt.quizId,
      (attemptsByQuizId.get(attempt.quizId) ?? 0) + 1,
    );

    if (attempt.passed !== null) {
      submittedCount += 1;
      if (attempt.passed) passedCount += 1;
    }
  }

  const avgQuizPassRate =
    submittedCount > 0
      ? Math.round((passedCount / submittedCount) * 1000) / 10
      : null;

  const avgPassThreshold =
    instructorQuizzes.length > 0
      ? Math.round(
          instructorQuizzes.reduce((sum, q) => sum + q.passPercent, 0) /
            instructorQuizzes.length,
        )
      : null;

  return { avgQuizPassRate, avgPassThreshold, attemptsByQuizId };
}

function groupByKey<T>(items: T[], getKey: (item: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const key = getKey(item);
    const list = map.get(key) ?? [];
    list.push(item);
    map.set(key, list);
  }
  return map;
}

/** Fetch and compute all live Instructor Dashboard overview metrics scoped to `instructorId`. */
export async function getInstructorDashboardData(
  instructorId: string,
): Promise<InstructorDashboardData> {
  const [
    usersRes,
    categoriesRes,
    coursesRes,
    modulesRes,
    lessonsRes,
    enrollmentsRes,
    progressRes,
    quizzesRes,
    questionsRes,
    attemptsRes,
    assignmentsRes,
    submissionsRes,
  ] = await Promise.all([
    apiClient.get<User[]>('/users'),
    apiClient.get<Category[]>('/categories'),
    apiClient.get<Course[]>('/courses'),
    apiClient.get<Module[]>('/modules'),
    apiClient.get<Lesson[]>('/lessons'),
    apiClient.get<Enrollment[]>('/enrollments'),
    apiClient.get<LessonProgress[]>('/lessonProgress'),
    apiClient.get<Quiz[]>('/quizzes'),
    apiClient.get<Question[]>('/questions'),
    apiClient.get<QuizAttempt[]>('/quizAttempts'),
    apiClient.get<Assignment[]>('/assignments'),
    apiClient.get<Submission[]>('/submissions'),
  ]);

  const userMap = new Map<string, SafeUser>(
    usersRes.data.map((u) => [u.id, toSafeUser(u)]),
  );
  const categoryMap = new Map<string, Category>(
    categoriesRes.data.map((c) => [c.id, c]),
  );

  const instructorCourses = coursesRes.data.filter(
    (c) => c.instructorId === instructorId,
  );
  const courseMap = new Map<string, Course>(
    instructorCourses.map((c) => [c.id, c]),
  );
  const courseIds = new Set(instructorCourses.map((c) => c.id));

  const enrollmentsByCourse = groupByKey(
    enrollmentsRes.data.filter((e) => courseIds.has(e.courseId)),
    (e) => e.courseId,
  );
  const modulesByCourse = groupByKey(
    modulesRes.data.filter((m) => courseIds.has(m.courseId)),
    (m) => m.courseId,
  );
  const lessonsByCourse = groupByKey(
    lessonsRes.data.filter((l) => courseIds.has(l.courseId)),
    (l) => l.courseId,
  );
  const lessonsByModule = groupByKey(
    lessonsRes.data.filter((l) => courseIds.has(l.courseId)),
    (l) => l.moduleId,
  );

  const instructorQuizzes = quizzesRes.data.filter((q) =>
    courseIds.has(q.courseId),
  );
  const quizzesByCourse = groupByKey(instructorQuizzes, (q) => q.courseId);

  const instructorAssignments = assignmentsRes.data.filter((a) =>
    courseIds.has(a.courseId),
  );
  const assignmentMap = new Map<string, Assignment>(
    instructorAssignments.map((a) => [a.id, a]),
  );
  const assignmentsByCourse = groupByKey(
    instructorAssignments,
    (a) => a.courseId,
  );

  // Completed lesson IDs nested as courseId -> userId -> Set<lessonId>
  const progressByCourseUser = new Map<string, Map<string, Set<string>>>();
  for (const progress of progressRes.data) {
    if (!progress.completed || !courseIds.has(progress.courseId)) continue;
    let userLessons = progressByCourseUser.get(progress.courseId);
    if (!userLessons) {
      userLessons = new Map<string, Set<string>>();
      progressByCourseUser.set(progress.courseId, userLessons);
    }
    let completedSet = userLessons.get(progress.userId);
    if (!completedSet) {
      completedSet = new Set<string>();
      userLessons.set(progress.userId, completedSet);
    }
    completedSet.add(progress.lessonId);
  }

  const coursePerformance: InstructorCoursePerformanceItem[] = instructorCourses
    .map((course) => {
      const courseEnrollments = enrollmentsByCourse.get(course.id) ?? [];
      const courseLessons = lessonsByCourse.get(course.id) ?? [];
      const publishedLessonIds = new Set(
        courseLessons.filter((l) => l.published).map((l) => l.id),
      );
      const completedByStudent =
        progressByCourseUser.get(course.id) ?? new Map<string, Set<string>>();

      return {
        course,
        categoryName: categoryMap.get(course.categoryId)?.name ?? 'General',
        studentCount: courseEnrollments.length,
        moduleCount: (modulesByCourse.get(course.id) ?? []).length,
        lessonCount: courseLessons.length,
        quizCount: (quizzesByCourse.get(course.id) ?? []).length,
        assignmentCount: (assignmentsByCourse.get(course.id) ?? []).length,
        avgCompletionPercent: computeCourseAvgCompletion(
          courseEnrollments,
          publishedLessonIds,
          completedByStudent,
        ),
      };
    })
    .sort((a, b) => {
      if (a.course.status !== b.course.status) {
        return a.course.status === 'published' ? -1 : 1;
      }
      return b.studentCount - a.studentCount;
    });

  const pendingSubmissions: PendingSubmissionRow[] = submissionsRes.data
    .filter(
      (sub) => sub.marks === null && assignmentMap.has(sub.assignmentId),
    )
    .map((sub) => {
      const assignment = assignmentMap.get(sub.assignmentId)!;
      const course = courseMap.get(assignment.courseId);
      const student = userMap.get(sub.userId);

      return {
        id: sub.id,
        assignmentId: sub.assignmentId,
        assignmentTitle: assignment.title,
        courseId: assignment.courseId,
        courseTitle: course?.title ?? 'Course',
        studentId: sub.userId,
        studentName: student?.name ?? 'Unknown student',
        fileName: sub.fileName,
        fileSize: sub.fileSize,
        isLate: sub.isLate,
        submittedAt: sub.submittedAt,
      };
    })
    .sort(
      (a, b) =>
        new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
    );

  const { avgQuizPassRate, avgPassThreshold, attemptsByQuizId } =
    computeQuizStats(instructorQuizzes, attemptsRes.data);

  const questionCountByQuizId = new Map<string, number>();
  for (const question of questionsRes.data) {
    questionCountByQuizId.set(
      question.quizId,
      (questionCountByQuizId.get(question.quizId) ?? 0) + 1,
    );
  }

  const activeQuizzes: ActiveQuizItem[] = [...instructorQuizzes]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .map((quiz) => ({
      id: quiz.id,
      courseId: quiz.courseId,
      courseTitle: courseMap.get(quiz.courseId)?.title ?? 'Course',
      title: quiz.title,
      timeLimitMinutes: quiz.timeLimitMinutes,
      passPercent: quiz.passPercent,
      questionCount: questionCountByQuizId.get(quiz.id) ?? 0,
      attemptCount: attemptsByQuizId.get(quiz.id) ?? 0,
    }));

  const modules: InstructorModuleOption[] = modulesRes.data
    .filter((m) => courseIds.has(m.courseId))
    .map((mod) => ({
      id: mod.id,
      courseId: mod.courseId,
      courseTitle: courseMap.get(mod.courseId)?.title ?? 'Course',
      title: mod.title,
      position: mod.position,
      lessons: [...(lessonsByModule.get(mod.id) ?? [])].sort(
        (a, b) => a.position - b.position,
      ),
    }))
    .sort((a, b) => {
      if (a.courseTitle !== b.courseTitle) {
        return a.courseTitle.localeCompare(b.courseTitle);
      }
      return a.position - b.position;
    });

  const instructorEnrollments = enrollmentsRes.data.filter((e) =>
    courseIds.has(e.courseId),
  );
  const weekCutoff = Date.now() - ONE_WEEK_MS;
  const newEnrollmentsThisWeek = instructorEnrollments.filter((e) => {
    const time = new Date(e.enrolledAt).getTime();
    return !Number.isNaN(time) && time >= weekCutoff;
  }).length;

  const publishedCourses = instructorCourses.filter(
    (c) => c.status === 'published',
  ).length;

  return {
    kpis: {
      assignedCourses: instructorCourses.length,
      publishedCourses,
      draftCourses: instructorCourses.length - publishedCourses,
      enrolledStudents: instructorEnrollments.length,
      newEnrollmentsThisWeek,
      avgQuizPassRate,
      avgPassThreshold,
      pendingReviews: pendingSubmissions.length,
      latePendingReviews: pendingSubmissions.filter((s) => s.isLate).length,
    },
    courses: coursePerformance,
    pendingSubmissions,
    activeQuizzes,
    modules,
  };
}
