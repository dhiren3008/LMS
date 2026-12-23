import { apiClient } from '@/api/client';
import type { Course } from '@/types';

/** Fetch all published courses for the public catalogue/home page. */
export async function getPublishedCourses(): Promise<Course[]> {
  const response = await apiClient.get<Course[]>('/courses', {
    params: { status: 'published' },
  });
  return response.data;
}
