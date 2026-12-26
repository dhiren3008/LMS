import { z } from 'zod';
import { nonNegativeNumber, optionalImageSource, requiredText } from '@/lib/validations';

export const courseFormSchema = z
  .object({
    title: requiredText('Course title', 3, 120),
    description: requiredText('Description', 10, 1000),
    thumbnail: optionalImageSource,
    categoryId: z.string().min(1, 'Please select a category'),
    subcategoryId: z.string().nullable(),
    isFree: z.boolean(),
    price: nonNegativeNumber('Price'),
    level: z.enum(['beginner', 'intermediate', 'advanced']),
    status: z.enum(['draft', 'published']),
    instructorId: z.string().min(1, 'Please assign an instructor'),
  })
  .refine((data) => data.isFree || data.price > 0, {
    message: 'Paid courses must have a price greater than 0',
    path: ['price'],
  });

export type CourseFormValues = z.infer<typeof courseFormSchema>;
