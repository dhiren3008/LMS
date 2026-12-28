import { z } from 'zod';
import { requiredText, requiredUrlOrPath } from '@/lib/validations';

/** Validation schema for creating or renaming a course module. */
export const moduleFormSchema = z.object({
  title: requiredText('Module title', 3, 100),
});

export type ModuleFormValues = z.infer<typeof moduleFormSchema>;

/** Validation schema for creating or editing a lesson inside a module. */
export const lessonFormSchema = z.object({
  title: requiredText('Lesson title', 3, 120),
  description: requiredText('Description', 5, 1000),
  videoUrl: requiredUrlOrPath('Video URL'),
  attachmentUrl: z.string(),
  attachmentName: z.string(),
  isPreview: z.boolean(),
  published: z.boolean(),
});

export type LessonFormValues = z.infer<typeof lessonFormSchema>;
