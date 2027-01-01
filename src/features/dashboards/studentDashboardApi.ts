import { apiClient } from '@/api/client';
import { toSafeUser } from '@/features/auth/authApi';
import { generateNextId } from '@/lib/id';
import { IST_TIMEZONE } from '@/lib/utils';
import type {
  Assignment,
  Bookmark,
  Category,
  Certificate,
  Course,
  Enrollment,
  Lesson,
  LessonProgress,
  Module,
  Question,
  Quiz,
  QuizAttempt,
  Submission,
  User,
} from '@/types';

export type StudentCourseState = 'completed' | 'in_progress' | 'available';

export interface ContinueLearningItem {
  lessonId: string;
  lessonTitle: string;
  moduleNumber: number;
  lessonNumber: number;
  courseId: string;
  courseTitle: string;
  courseThumbnail: string;
  instructorName: string;
  lastSecond: number;
  attachmentUrl: string;
  attachmentName: string;
  completedCount: number;
  totalCount: number;
  progressPercent: number;
  updatedAt: string;
  bookmarkId: string | null;
}

export interface StudentCourseCardItem {
  course: Course;
  categoryName: string;
  parentCategoryId: string;
  instructorName: string;
  moduleCount: number;
  freePreviewCount: number;
  isEnrolled: boolean;
  isCompleted: boolean;
  progressPercent?: number;
  certificateCode: string | null;
  state: StudentCourseState;
}

export type StudentUpcomingTask =
  | {
      kind: 'quiz';
      id: string;
      courseId: string;
      courseTitle: string;
      title: string;
      questionCount: number;
      timeLimitMinutes: number;
      passPercent: number;
      attemptsUsed: number;
      maxAttempts: number;
    }
  | {
      kind: 'assignment';
      id: string;
      courseId: string;
      courseTitle: string;
      title: string;
      deadline: string;
      maxMarks: number;
      isPastDue: boolean;
    };

export interface StudentBookmarkItem {
  id: string;
  lessonId: string;
  lessonTitle: string;
  courseId: string;
  courseTitle: string;
  createdAt: string;
}

export interface StudentDashboardData {
  streakDays: number;
  continueLearning: ContinueLearningItem | null;
  courses: StudentCourseCardItem[];
  parentCategories: Category[];
  upcomingTasks: StudentUpcomingTask[];
  bookmarks: StudentBookmarkItem[];
}

function toISTDayKey(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('en-CA', {
    timeZone: IST_TIMEZONE,
  });
}

function shiftDayKey(dayKey: string, deltaDays: number): string {
  const [year, month, day] = dayKey.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return utc.toISOString().slice(0, 10);
}

/** Count consecutive IST calendar days of activity ending today or yesterday. */
function computeStudyStreak(isoDates: string[]): number {
  if (isoDates.length === 0) return 0;

  const activeDays = new Set(isoDates.map(toISTDayKey));
  const todayKey = toISTDayKey(new Date().toISOString());
  const yesterdayKey = shiftDayKey(todayKey, -1);

  let cursor = activeDays.has(todayKey)
    ? todayKey
    : activeDays.has(yesterdayKey)
      ? yesterdayKey
      : null;

  if (!cursor) return 0;

  let streak = 0;
  while (activeDays.has(cursor)) {
    streak += 1;
    cursor = shiftDayKey(cursor, -1);
  }
  return streak;
}

function getParentCategoryId(
  course: Course,
  categoryMap: Map<string, Category>,
): string {
  const category = categoryMap.get(course.categoryId);
  if (!category) return course.categoryId;
  return category.parentId ?? category.id;
}

/** Load and derive all data needed for the Student Dashboard Overview. */
export async function getStudentDashboardData(
  userId: string,
): Promise<StudentDashboardData> {
  const [
    usersRes,
    categoriesRes,
    coursesRes,
    modulesRes,
    lessonsRes,
    enrollmentsRes,
    progressRes,
    bookmarksRes,
    quizzesRes,
    questionsRes,
    attemptsRes,
    assignmentsRes,
    submissionsRes,
    certificatesRes,
  ] = await Promise.all([
    apiClient.get<User[]>('/users'),
    apiClient.get<Category[]>('/categories'),
    apiClient.get<Course[]>('/courses'),
    apiClient.get<Module[]>('/modules'),
    apiClient.get<Lesson[]>('/lessons'),
    apiClient.get<Enrollment[]>('/enrollments'),
    apiClient.get<LessonProgress[]>('/lessonProgress'),
    apiClient.get<Bookmark[]>('/bookmarks'),
    apiClient.get<Quiz[]>('/quizzes'),
    apiClient.get<Question[]>('/questions'),
    apiClient.get<QuizAttempt[]>('/quizAttempts'),
    apiClient.get<Assignment[]>('/assignments'),
    apiClient.get<Submission[]>('/submissions'),
    apiClient.get<Certificate[]>('/certificates'),
  ]);

  const safeUsers = usersRes.data.map(toSafeUser);
  const userNameMap = new Map(safeUsers.map((u) => [u.id, u.name]));
  const categoryMap = new Map(categoriesRes.data.map((c) => [c.id, c]));
  const parentCategories = categoriesRes.data.filter((c) => c.parentId === null);

  // Students only ever see published courses and published lessons
  const publishedCourses = coursesRes.data.filter((c) => c.status === 'published');
  const courseMap = new Map(publishedCourses.map((c) => [c.id, c]));
  const publishedLessons = lessonsRes.data.filter((l) => l.published);
  const lessonMap = new Map(publishedLessons.map((l) => [l.id, l]));

  const myEnrollments = enrollmentsRes.data.filter((e) => e.userId === userId);
  const enrollmentMap = new Map(myEnrollments.map((e) => [e.courseId, e]));
  const myProgress = progressRes.data.filter((p) => p.userId === userId);
  const progressByLesson = new Map(myProgress.map((p) => [p.lessonId, p]));
  const myBookmarks = bookmarksRes.data.filter((b) => b.userId === userId);
  const bookmarkByLesson = new Map(myBookmarks.map((b) => [b.lessonId, b]));
  const myAttempts = attemptsRes.data.filter((a) => a.userId === userId);
  const mySubmissions = submissionsRes.data.filter((s) => s.userId === userId);
  const myCertByCourse = new Map(
    certificatesRes.data
      .filter((c) => c.userId === userId)
      .map((c) => [c.courseId, c.code]),
  );

  // Group modules and published lessons by course
  const modulesByCourse = new Map<string, Module[]>();
  for (const mod of modulesRes.data) {
    const list = modulesByCourse.get(mod.courseId) ?? [];
    list.push(mod);
    modulesByCourse.set(mod.courseId, list);
  }
  for (const list of modulesByCourse.values()) {
    list.sort((a, b) => a.position - b.position);
  }

  const lessonsByCourse = new Map<string, Lesson[]>();
  for (const lesson of publishedLessons) {
    const list = lessonsByCourse.get(lesson.courseId) ?? [];
    list.push(lesson);
    lessonsByCourse.set(lesson.courseId, list);
  }

  // 1. Streak (derived from real IST activity dates)
  const streakDates = [
    ...myProgress.map((p) => p.updatedAt),
    ...myAttempts.map((a) => a.startedAt),
    ...mySubmissions.map((s) => s.submittedAt),
  ];
  const streakDays = computeStudyStreak(streakDates);

  // 2. Continue learning hero item
  let continueLearning: ContinueLearningItem | null = null;
  const candidateProgress = myProgress
    .filter((p) => {
      if (p.completed) return false;
      const lesson = lessonMap.get(p.lessonId);
      return Boolean(lesson && enrollmentMap.has(lesson.courseId));
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  let targetLesson: Lesson | undefined;
  let targetProgress: LessonProgress | undefined;

  if (candidateProgress.length > 0) {
    targetProgress = candidateProgress[0];
    targetLesson = lessonMap.get(targetProgress.lessonId);
  } else {
    // Fallback: first unfinished published lesson in the most recent enrollment
    const sortedEnrollments = [...myEnrollments].sort((a, b) =>
      b.enrolledAt.localeCompare(a.enrolledAt),
    );
    for (const enrollment of sortedEnrollments) {
      const courseLessons = lessonsByCourse.get(enrollment.courseId) ?? [];
      const firstUnfinished = courseLessons.find(
        (l) => !progressByLesson.get(l.id)?.completed,
      );
      if (firstUnfinished) {
        targetLesson = firstUnfinished;
        targetProgress = progressByLesson.get(firstUnfinished.id);
        break;
      }
    }
  }

  if (targetLesson) {
    const course = courseMap.get(targetLesson.courseId);
    if (course) {
      const courseModules = modulesByCourse.get(course.id) ?? [];
      const moduleIdx = courseModules.findIndex((m) => m.id === targetLesson.moduleId);
      const moduleLessons = (lessonsByCourse.get(course.id) ?? [])
        .filter((l) => l.moduleId === targetLesson.moduleId)
        .sort((a, b) => a.position - b.position);
      const lessonIdx = moduleLessons.findIndex((l) => l.id === targetLesson.id);

      const courseLessons = lessonsByCourse.get(course.id) ?? [];
      const completedCount = courseLessons.filter(
        (l) => progressByLesson.get(l.id)?.completed,
      ).length;
      const totalCount = courseLessons.length;
      const progressPercent =
        totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

      continueLearning = {
        lessonId: targetLesson.id,
        lessonTitle: targetLesson.title,
        moduleNumber: moduleIdx >= 0 ? moduleIdx + 1 : 1,
        lessonNumber: lessonIdx >= 0 ? lessonIdx + 1 : 1,
        courseId: course.id,
        courseTitle: course.title,
        courseThumbnail: course.thumbnail,
        instructorName: userNameMap.get(course.instructorId) ?? 'Instructor',
        lastSecond: targetProgress?.lastSecond ?? 0,
        attachmentUrl: targetLesson.attachmentUrl,
        attachmentName: targetLesson.attachmentName,
        completedCount,
        totalCount,
        progressPercent,
        updatedAt:
          targetProgress?.updatedAt ??
          enrollmentMap.get(course.id)?.enrolledAt ??
          course.createdAt,
        bookmarkId: bookmarkByLesson.get(targetLesson.id)?.id ?? null,
      };
    }
  }

  // 3. Courses for you grid items (enrolled first, then available)
  const courses: StudentCourseCardItem[] = publishedCourses.map((course) => {
    const enrollment = enrollmentMap.get(course.id);
    const courseLessons = lessonsByCourse.get(course.id) ?? [];
    const totalCount = courseLessons.length;
    const completedCount = courseLessons.filter(
      (l) => progressByLesson.get(l.id)?.completed,
    ).length;
    const isEnrolled = Boolean(enrollment);
    const progressPercent = isEnrolled
      ? totalCount > 0
        ? Math.round((completedCount / totalCount) * 100)
        : enrollment?.completedAt
          ? 100
          : 0
      : undefined;
    const isCompleted =
      isEnrolled && (Boolean(enrollment?.completedAt) || progressPercent === 100);
    const parentCategoryId = getParentCategoryId(course, categoryMap);
    const categoryName =
      categoryMap.get(parentCategoryId)?.name ??
      categoryMap.get(course.categoryId)?.name ??
      'General';

    return {
      course,
      categoryName,
      parentCategoryId,
      instructorName: userNameMap.get(course.instructorId) ?? 'Instructor',
      moduleCount: (modulesByCourse.get(course.id) ?? []).length,
      freePreviewCount: courseLessons.filter((l) => l.isPreview).length,
      isEnrolled,
      isCompleted,
      progressPercent,
      certificateCode: myCertByCourse.get(course.id) ?? null,
      state: isCompleted ? 'completed' : isEnrolled ? 'in_progress' : 'available',
    };
  });

  const stateOrder: Record<StudentCourseState, number> = {
    in_progress: 0,
    completed: 1,
    available: 2,
  };
  courses.sort((a, b) => stateOrder[a.state] - stateOrder[b.state]);

  // 4. Upcoming quizzes & assignments for enrolled courses
  const questionCountByQuiz = new Map<string, number>();
  for (const question of questionsRes.data) {
    questionCountByQuiz.set(
      question.quizId,
      (questionCountByQuiz.get(question.quizId) ?? 0) + 1,
    );
  }

  const upcomingQuizzes: StudentUpcomingTask[] = quizzesRes.data
    .filter((quiz) => {
      if (!enrollmentMap.has(quiz.courseId) || !courseMap.has(quiz.courseId)) {
        return false;
      }
      const attempts = myAttempts.filter((a) => a.quizId === quiz.id);
      const hasPassed = attempts.some((a) => a.passed === true);
      return !hasPassed && attempts.length < quiz.maxAttempts;
    })
    .map((quiz) => ({
      kind: 'quiz',
      id: quiz.id,
      courseId: quiz.courseId,
      courseTitle: courseMap.get(quiz.courseId)?.title ?? 'Course',
      title: quiz.title,
      questionCount: questionCountByQuiz.get(quiz.id) ?? 0,
      timeLimitMinutes: quiz.timeLimitMinutes,
      passPercent: quiz.passPercent,
      attemptsUsed: myAttempts.filter((a) => a.quizId === quiz.id).length,
      maxAttempts: quiz.maxAttempts,
    }));

  const submittedAssignmentIds = new Set(mySubmissions.map((s) => s.assignmentId));
  const nowMs = Date.now();
  const upcomingAssignments: StudentUpcomingTask[] = assignmentsRes.data
    .filter(
      (assignment) =>
        enrollmentMap.has(assignment.courseId) &&
        courseMap.has(assignment.courseId) &&
        !submittedAssignmentIds.has(assignment.id),
    )
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .map((assignment) => ({
      kind: 'assignment',
      id: assignment.id,
      courseId: assignment.courseId,
      courseTitle: courseMap.get(assignment.courseId)?.title ?? 'Course',
      title: assignment.title,
      deadline: assignment.deadline,
      maxMarks: assignment.maxMarks,
      isPastDue: new Date(assignment.deadline).getTime() < nowMs,
    }));

  // 5. Bookmarked published lessons
  const bookmarks: StudentBookmarkItem[] = myBookmarks
    .filter((b) => lessonMap.has(b.lessonId) && courseMap.has(b.courseId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((b) => ({
      id: b.id,
      lessonId: b.lessonId,
      lessonTitle: lessonMap.get(b.lessonId)?.title ?? 'Lesson',
      courseId: b.courseId,
      courseTitle: courseMap.get(b.courseId)?.title ?? 'Course',
      createdAt: b.createdAt,
    }));

  return {
    streakDays,
    continueLearning,
    courses,
    parentCategories,
    upcomingTasks: [...upcomingQuizzes, ...upcomingAssignments],
    bookmarks,
  };
}

/** Add or remove a lesson bookmark in db.json. Returns the new bookmark or null. */
export async function toggleLessonBookmark(params: {
  userId: string;
  lessonId: string;
  courseId: string;
  existingBookmarkId: string | null;
}): Promise<Bookmark | null> {
  if (params.existingBookmarkId) {
    await apiClient.delete(`/bookmarks/${params.existingBookmarkId}`);
    return null;
  }

  const id = await generateNextId('bookmarks');
  const payload: Bookmark = {
    id,
    userId: params.userId,
    lessonId: params.lessonId,
    courseId: params.courseId,
    createdAt: new Date().toISOString(),
  };
  const response = await apiClient.post<Bookmark>('/bookmarks', payload);
  return response.data;
}