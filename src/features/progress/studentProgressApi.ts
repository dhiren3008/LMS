import { apiClient } from '@/api/client';
import { toSafeUser } from '@/features/auth/authApi';
import type {
  Assignment,
  Course,
  Enrollment,
  Lesson,
  LessonProgress,
  Quiz,
  QuizAttempt,
  SafeUser,
  Submission,
  User,
} from '@/types';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const INACTIVE_THRESHOLD_DAYS = 14;

export type StudentProgressStatus = 'completed' | 'on_track' | 'needs_attention';

export interface StudentLessonDetail {
  id: string;
  title: string;
  completed: boolean;
  updatedAt: string | null;
}

export interface StudentQuizDetail {
  id: string;
  title: string;
  attemptsUsed: number;
  bestScorePercent: number | null;
  passed: boolean;
}

export interface StudentAssignmentDetail {
  id: string;
  title: string;
  maxMarks: number;
  status: 'missing' | 'pending' | 'graded';
  marks: number | null;
  isLate: boolean;
}

export interface StudentProgressRow {
  enrollmentId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentAvatar: string;
  courseId: string;
  courseTitle: string;
  lessonsCompleted: number;
  totalLessons: number;
  progressPercent: number;
  quizAvgPercent: number | null;
  lastActiveAt: string;
  status: StudentProgressStatus;
  lessonDetails: StudentLessonDetail[];
  quizDetails: StudentQuizDetail[];
  assignmentDetails: StudentAssignmentDetail[];
}

export interface StudentProgressData {
  courses: Array<Pick<Course, 'id' | 'title' | 'status'>>;
  rows: StudentProgressRow[];
}

const STATUS_SORT_ORDER: Record<StudentProgressStatus, number> = {
  needs_attention: 0,
  on_track: 1,
  completed: 2,
};

function getLatestTimestamp(timestamps: string[], fallback: string): string {
  let latestValue = fallback;
  let latestMs = new Date(fallback).getTime();

  for (const ts of timestamps) {
    const ms = new Date(ts).getTime();
    if (Number.isNaN(ms)) continue;
    if (Number.isNaN(latestMs) || ms > latestMs) {
      latestMs = ms;
      latestValue = ts;
    }
  }

  return latestValue;
}

function deriveProgressStatus(
  progressPercent: number,
  quizAvgPercent: number | null,
  lastActiveAt: string,
  hasCompletedAt: boolean,
): StudentProgressStatus {
  if (hasCompletedAt || progressPercent === 100) return 'completed';

  const lastActiveMs = new Date(lastActiveAt).getTime();
  const daysInactive = Number.isNaN(lastActiveMs)
    ? 0
    : (Date.now() - lastActiveMs) / MS_PER_DAY;

  if (
    progressPercent < 50 ||
    (quizAvgPercent !== null && quizAvgPercent < 60) ||
    daysInactive > INACTIVE_THRESHOLD_DAYS
  ) {
    return 'needs_attention';
  }

  return 'on_track';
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

/** Fetch and compute student progress rows strictly scoped to courses owned by `instructorId`. */
export async function getInstructorStudentProgress(
  instructorId: string,
): Promise<StudentProgressData> {
  const [
    usersRes,
    coursesRes,
    enrollmentsRes,
    lessonsRes,
    progressRes,
    quizzesRes,
    attemptsRes,
    assignmentsRes,
    submissionsRes,
  ] = await Promise.all([
    apiClient.get<User[]>('/users'),
    apiClient.get<Course[]>('/courses'),
    apiClient.get<Enrollment[]>('/enrollments'),
    apiClient.get<Lesson[]>('/lessons'),
    apiClient.get<LessonProgress[]>('/lessonProgress'),
    apiClient.get<Quiz[]>('/quizzes'),
    apiClient.get<QuizAttempt[]>('/quizAttempts'),
    apiClient.get<Assignment[]>('/assignments'),
    apiClient.get<Submission[]>('/submissions'),
  ]);

  const userMap = new Map<string, SafeUser>(
    usersRes.data.map((u) => [u.id, toSafeUser(u)]),
  );

  const instructorCourses = coursesRes.data.filter(
    (c) => c.instructorId === instructorId,
  );
  const courseMap = new Map<string, Course>(instructorCourses.map((c) => [c.id, c]));
  const courseIds = new Set(instructorCourses.map((c) => c.id));

  const publishedLessonsByCourse = groupByKey(
    lessonsRes.data.filter((l) => courseIds.has(l.courseId) && l.published),
    (l) => l.courseId,
  );
  const progressByKey = new Map<string, LessonProgress>();
  for (const prog of progressRes.data) {
    if (!courseIds.has(prog.courseId)) continue;
    progressByKey.set(`${prog.userId}:${prog.lessonId}`, prog);
  }

  const quizzesByCourse = groupByKey(
    quizzesRes.data.filter((q) => courseIds.has(q.courseId)),
    (q) => q.courseId,
  );
  const attemptsByKey = groupByKey(
    attemptsRes.data.filter((a) => a.submittedAt !== null),
    (a) => `${a.userId}:${a.quizId}`,
  );

  const assignmentsByCourse = groupByKey(
    assignmentsRes.data.filter((a) => courseIds.has(a.courseId)),
    (a) => a.courseId,
  );
  const submissionsByKey = groupByKey(
    submissionsRes.data,
    (s) => `${s.userId}:${s.assignmentId}`,
  );

  const rows: StudentProgressRow[] = [];

  for (const enrollment of enrollmentsRes.data) {
    const course = courseMap.get(enrollment.courseId);
    const student = userMap.get(enrollment.userId);
    if (!course || !student) continue;

    const activityTimestamps: string[] = [];
    const courseLessons = publishedLessonsByCourse.get(course.id) ?? [];

    const lessonDetails: StudentLessonDetail[] = courseLessons
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((lesson) => {
        const prog = progressByKey.get(`${student.id}:${lesson.id}`);
        if (prog?.updatedAt) activityTimestamps.push(prog.updatedAt);
        return {
          id: lesson.id,
          title: lesson.title,
          completed: Boolean(prog?.completed),
          updatedAt: prog?.updatedAt ?? null,
        };
      });

    const lessonsCompleted = lessonDetails.filter((l) => l.completed).length;
    const totalLessons = lessonDetails.length;
    const progressPercent =
      totalLessons > 0
        ? Math.round((lessonsCompleted / totalLessons) * 100)
        : enrollment.completedAt
          ? 100
          : 0;

    const courseQuizzes = quizzesByCourse.get(course.id) ?? [];
    const scoredQuizValues: number[] = [];

    const quizDetails: StudentQuizDetail[] = courseQuizzes.map((quiz) => {
      const quizAttempts = attemptsByKey.get(`${student.id}:${quiz.id}`) ?? [];
      let bestScorePercent: number | null = null;
      let passed = false;

      for (const attempt of quizAttempts) {
        if (attempt.submittedAt) activityTimestamps.push(attempt.submittedAt);
        if (attempt.scorePercent !== null) {
          scoredQuizValues.push(attempt.scorePercent);
          if (bestScorePercent === null || attempt.scorePercent > bestScorePercent) {
            bestScorePercent = attempt.scorePercent;
          }
        }
        if (attempt.passed) passed = true;
      }

      return {
        id: quiz.id,
        title: quiz.title,
        attemptsUsed: quizAttempts.length,
        bestScorePercent,
        passed,
      };
    });

    const quizAvgPercent =
      scoredQuizValues.length > 0
        ? Math.round(
            scoredQuizValues.reduce((sum, score) => sum + score, 0) /
              scoredQuizValues.length,
          )
        : null;

    const courseAssignments = assignmentsByCourse.get(course.id) ?? [];
    const assignmentDetails: StudentAssignmentDetail[] = courseAssignments.map((assign) => {
      const subs = submissionsByKey.get(`${student.id}:${assign.id}`) ?? [];
      if (subs.length === 0) {
        return {
          id: assign.id,
          title: assign.title,
          maxMarks: assign.maxMarks,
          status: 'missing',
          marks: null,
          isLate: false,
        };
      }

      const latestSub = subs.reduce((latest, current) =>
        current.version >= latest.version ? current : latest,
      );
      activityTimestamps.push(latestSub.submittedAt);

      return {
        id: assign.id,
        title: assign.title,
        maxMarks: assign.maxMarks,
        status: latestSub.marks !== null ? 'graded' : 'pending',
        marks: latestSub.marks,
        isLate: latestSub.isLate,
      };
    });

    const lastActiveAt = getLatestTimestamp(activityTimestamps, enrollment.enrolledAt);
    const status = deriveProgressStatus(
      progressPercent,
      quizAvgPercent,
      lastActiveAt,
      Boolean(enrollment.completedAt),
    );

    rows.push({
      enrollmentId: enrollment.id,
      studentId: student.id,
      studentName: student.name,
      studentEmail: student.email,
      studentAvatar: student.avatar,
      courseId: course.id,
      courseTitle: course.title,
      lessonsCompleted,
      totalLessons,
      progressPercent,
      quizAvgPercent,
      lastActiveAt,
      status,
      lessonDetails,
      quizDetails,
      assignmentDetails,
    });
  }

  rows.sort((a, b) => {
    const statusDiff = STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status];
    if (statusDiff !== 0) return statusDiff;
    return a.studentName.localeCompare(b.studentName);
  });

  return {
    courses: instructorCourses.map((c) => ({
      id: c.id,
      title: c.title,
      status: c.status,
    })),
    rows,
  };
}
