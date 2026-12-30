import { apiClient } from '@/api/client';
import { getCourseById } from '@/features/courses/coursesApi';
import type { LessonFormValues, ModuleFormValues } from '@/features/courses/contentSchemas';
import type { Course, Lesson, Module } from '@/types';

export interface CourseContentData {
  course: Course;
  modules: Module[];
  lessons: Lesson[];
}

/** Fetch a course with its modules and lessons sorted ascending by position. */
export async function getCourseContent(courseId: string): Promise<CourseContentData> {
  const [course, modulesRes, lessonsRes] = await Promise.all([
    getCourseById(courseId),
    apiClient.get<Module[]>('/modules', { params: { courseId } }),
    apiClient.get<Lesson[]>('/lessons', { params: { courseId } }),
  ]);

  return {
    course,
    modules: [...modulesRes.data].sort((a, b) => a.position - b.position),
    lessons: [...lessonsRes.data].sort((a, b) => a.position - b.position),
  };
}

/** Create a new module in db.json. */
export async function createModule(
  courseId: string,
  position: number,
  values: ModuleFormValues,
): Promise<Module> {
  const response = await apiClient.post<Module>('/modules', {
    courseId,
    position,
    ...values,
  });
  return response.data;
}

/** Update an existing module in db.json. */
export async function updateModule(
  moduleId: string,
  values: ModuleFormValues,
): Promise<Module> {
  const response = await apiClient.patch<Module>(`/modules/${moduleId}`, values);
  return response.data;
}

/** Delete a module and all of its child lessons so no orphaned lessons remain in db.json. */
export async function deleteModuleWithLessons(
  moduleId: string,
  lessonIds: string[],
): Promise<void> {
  await Promise.all(lessonIds.map((id) => apiClient.delete(`/lessons/${id}`)));
  await apiClient.delete(`/modules/${moduleId}`);
}

/** Create a new lesson inside a module in db.json. */
export async function createLesson(
  courseId: string,
  moduleId: string,
  position: number,
  values: LessonFormValues,
): Promise<Lesson> {
  const response = await apiClient.post<Lesson>('/lessons', {
    courseId,
    moduleId,
    position,
    ...values,
  });
  return response.data;
}

/** Update an existing lesson in db.json. */
export async function updateLesson(
  lessonId: string,
  values: LessonFormValues,
): Promise<Lesson> {
  const response = await apiClient.patch<Lesson>(`/lessons/${lessonId}`, values);
  return response.data;
}

/** Delete a single lesson from db.json. */
export async function deleteLesson(lessonId: string): Promise<void> {
  await apiClient.delete(`/lessons/${lessonId}`);
}

/** Swap the `position` values of two modules or two lessons and persist both to db.json. */
export async function swapPositions(
  collection: 'modules' | 'lessons',
  first: { id: string; position: number },
  second: { id: string; position: number },
): Promise<void> {
  await Promise.all([
    apiClient.patch(`/${collection}/${first.id}`, { position: second.position }),
    apiClient.patch(`/${collection}/${second.id}`, { position: first.position }),
  ]);
}

/** Toggle a lesson's free-preview flag and persist to db.json. */
export async function toggleLessonPreview(
  lessonId: string,
  isPreview: boolean,
): Promise<Lesson> {
  const response = await apiClient.patch<Lesson>(`/lessons/${lessonId}`, { isPreview });
  return response.data;
}