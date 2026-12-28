import { z } from 'zod';
import { DEFAULT_TIMEZONE } from '@/features/auth/profileOptions';
import {
  emailField,
  optionalImageSource,
  PASSWORD_MISMATCH_MESSAGE,
  passwordField,
  requiredText,
} from '@/lib/validations';

export const loginSchema = z.object({
  email: emailField,
  password: passwordField,
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: requiredText('Full name', 2, 80),
    email: emailField,
    password: passwordField,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: PASSWORD_MISMATCH_MESSAGE,
    path: ['confirmPassword'],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const forgotEmailSchema = z.object({
  email: emailField,
});

export type ForgotEmailFormValues = z.infer<typeof forgotEmailSchema>;

export const resetPasswordSchema = z
  .object({
    newPassword: passwordField,
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: PASSWORD_MISMATCH_MESSAGE,
    path: ['confirmPassword'],
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export const profileInfoSchema = z.object({
  name: requiredText('Full name', 2, 80),
  email: emailField,
  avatar: optionalImageSource,
  timezone: z.literal(DEFAULT_TIMEZONE),
  notificationDigest: z.enum(['instant', 'daily', 'weekly', 'off']),
});

export type ProfileInfoFormValues = z.infer<typeof profileInfoSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordField,
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: PASSWORD_MISMATCH_MESSAGE,
    path: ['confirmPassword'],
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
