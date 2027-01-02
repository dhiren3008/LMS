import { apiClient } from '@/api/client';
import { toSafeUser } from '@/features/auth/authApi';
import { generateNextId } from '@/lib/id';
import type {
  Bookmark,
  Category,
  Course,
  Enrollment,
  Lesson,
  LessonProgress,
  Module,
  SafeUser,
  User,
} from '@/types';

export interface LearningModuleGroup {
  module: Module;
  lessons: Lesson[];
}

export interface LearningCourseData {
  course: Course;
  categoryName: string;
  instructor: SafeUser | null;
  isEnrolled: boolean;
  syllabus: LearningModuleGroup[];
  flatLessons: Lesson[];
  activeLesson: Lesson | null;
  progressByLessonId: Record<string, LessonProgress>;
  bookmarkIdByLessonId: Record<string, string>;
  completedCount: number;
  totalLessonCount: number;
  progressPercent: number;
}

export interface SaveLessonProgressParams {
  userId: string;
  courseId: string;
  lessonId: string;
  lastSecond: number;
  completed?: boolean;
  existingProgressId?: string | null;
}

/** Compute course progress % strictly from completed published lessons / total published lessons. */
export function computeCourseProgress(
  flatLessons: readonly Lesson[],
  progressByLessonId: Record<string, LessonProgress>,
): { completedCount: number; totalLessonCount: number; progressPercent: number } {
  const totalLessonCount = flatLessons.length;
  const completedCount = flatLessons.filter(
    (lesson) => progressByLessonId[lesson.id]?.completed,
  ).length;
  const progressPercent =
    totalLessonCount > 0 ? Math.round((completedCount / totalLessonCount) * 100) : 0;

  return { completedCount, totalLessonCount, progressPercent };
}

/**
 * Load a published course's learning player data for a student.
 * Enforces enrollment access (non-enrolled students may only view free-preview lessons).
 */
export async function getLearningCourseData(
  courseId: string,
  userId: string,
  requestedLessonId?: string,
): Promise<LearningCourseData> {
  if (!courseId) {
    throw new Error('Course ID is missing.');
  }

  const [
    coursesRes,
    categoriesRes,
    usersRes,
    modulesRes,
    lessonsRes,
    enrollmentsRes,
    progressRes,
    bookmarksRes,
  ] = await Promise.all([
    apiClient.get<Course[]>('/courses', { params: { id: courseId } }),
    apiClient.get<Category[]>('/categories'),
    apiClient.get<User[]>('/users'),
    apiClient.get<Module[]>('/modules', { params: { courseId } }),
    apiClient.get<Lesson[]>('/lessons', { params: { courseId } }),
    apiClient.get<Enrollment[]>('/enrollments', { params: { userId, courseId } }),
    apiClient.get<LessonProgress[]>('/lessonProgress', { params: { userId, courseId } }),
    apiClient.get<Bookmark[]>('/bookmarks', { params: { userId, courseId } }),
  ]);

  const course = coursesRes.data[0];
  if (!course || course.status !== 'published') {
    throw new Error('This course is unavailable or not yet published.');
  }

  const categoryMap = new Map(categoriesRes.data.map((c) => [c.id, c]));
  const category = categoryMap.get(course.categoryId);
  const parentCategory = category?.parentId ? categoryMap.get(category.parentId) : category;
  const categoryName = parentCategory?.name ?? category?.name ?? 'General';

  const safeUsers = usersRes.data.map(toSafeUser);
  const instructor = safeUsers.find((u) => u.id === course.instructorId) ?? null;

  const isEnrolled = enrollmentsRes.data.length > 0;

  // Students only ever see published lessons, ordered by module then lesson position.
  const publishedLessons = lessonsRes.data.filter((l) => l.published);
  const sortedModules = [...modulesRes.data].sort((a, b) => a.position - b.position);

  const syllabus: LearningModuleGroup[] = sortedModules
    .map((mod) => ({
      module: mod,
      lessons: publishedLessons
        .filter((l) => l.moduleId === mod.id)
        .sort((a, b) => a.position - b.position),
    }))
    .filter((group) => group.lessons.length > 0);

  const flatLessons = syllabus.flatMap((group) => group.lessons);

  const progressByLessonId: Record<string, LessonProgress> = {};
  for (const entry of progressRes.data) {
    progressByLessonId[entry.lessonId] = entry;
  }

  const bookmarkIdByLessonId: Record<string, string> = {};
  for (const bookmark of bookmarksRes.data) {
    bookmarkIdByLessonId[bookmark.lessonId] = bookmark.id;
  }

  // Access guard & active lesson resolution
  let activeLesson: Lesson | null = null;

  if (requestedLessonId) {
    const requested = flatLessons.find((l) => l.id === requestedLessonId);
    if (!requested) {
      throw new Error('This lesson does not exist or has not been published yet.');
    }
    if (!isEnrolled && !requested.isPreview) {
      throw new Error('Please enroll in this course to access this lesson.');
    }
    activeLesson = requested;
  } else if (isEnrolled) {
    const unfinishedWithProgress = progressRes.data
      .filter((p) => !p.completed && flatLessons.some((l) => l.id === p.lessonId))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    const resumedLesson = unfinishedWithProgress[0]
      ? flatLessons.find((l) => l.id === unfinishedWithProgress[0].lessonId)
      : undefined;

    const firstUnfinished = flatLessons.find((l) => !progressByLessonId[l.id]?.completed);
    activeLesson = resumedLesson ?? firstUnfinished ?? flatLessons[0] ?? null;
  } else {
    const firstPreview = flatLessons.find((l) => l.isPreview);
    if (!firstPreview) {
      throw new Error('Please enroll in this course to start learning.');
    }
    activeLesson = firstPreview;
  }

  const { completedCount, totalLessonCount, progressPercent } = computeCourseProgress(
    flatLessons,
    progressByLessonId,
  );

  return {
    course,
    categoryName,
    instructor,
    isEnrolled,
    syllabus,
    flatLessons,
    activeLesson,
    progressByLessonId,
    bookmarkIdByLessonId,
    completedCount,
    totalLessonCount,
    progressPercent,
  };
}

/**
 * Create or update a student's lessonProgress record in db.json.
 * Checks for an existing record before creating to prevent duplicate rows on rapid saves.
 */
export async function saveLessonProgress(
  params: SaveLessonProgressParams,
): Promise<LessonProgress> {
  const safeSecond = Math.max(0, Math.floor(params.lastSecond));
  const now = new Date().toISOString();

  let targetId = params.existingProgressId ?? null;
  let existingCompleted = false;

  if (!targetId) {
    const existingRes = await apiClient.get<LessonProgress[]>('/lessonProgress', {
      params: { userId: params.userId, lessonId: params.lessonId },
    });
    if (existingRes.data.length > 0) {
      targetId = existingRes.data[0].id;
      existingCompleted = existingRes.data[0].completed;
    }
  }

  if (targetId) {
    const patchPayload: Partial<LessonProgress> = {
      lastSecond: safeSecond,
      updatedAt: now,
    };
    if (typeof params.completed === 'boolean') {
      patchPayload.completed = params.completed;
    } else if (existingCompleted) {
      patchPayload.completed = true;
    }

    const response = await apiClient.patch<LessonProgress>(
      `/lessonProgress/${targetId}`,
      patchPayload,
    );
    return response.data;
  }

  const id = await generateNextId('lessonProgress');
  const payload: LessonProgress = {
    id,
    userId: params.userId,
    lessonId: params.lessonId,
    courseId: params.courseId,
    lastSecond: safeSecond,
    completed: params.completed ?? false,
    updatedAt: now,
  };

  const response = await apiClient.post<LessonProgress>('/lessonProgress', payload);
  return response.data;
}
