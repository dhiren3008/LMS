import { z } from 'zod';
import { requiredText } from '@/lib/validations';

/** Zod schema for Admin manual student enrollment modal. */
export const enrollStudentSchema = z.object({
  userId: requiredText('Student', 1),
  courseId: requiredText('Course', 1),
  paymentMode: z.enum(['paid', 'comp']),
});

export type EnrollStudentFormValues = z.infer<typeof enrollStudentSchema>;
