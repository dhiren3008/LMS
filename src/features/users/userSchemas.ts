import { z } from 'zod';
import { emailField, requiredText } from '@/lib/validations';

/** Single source of truth for the Admin Edit User form. */
export const editUserSchema = z.object({
  name: requiredText('Full name', 2, 80),
  email: emailField,
  role: z.enum(['admin', 'instructor', 'student']),
  status: z.enum(['active', 'inactive']),
});

export type EditUserFormValues = z.infer<typeof editUserSchema>;
