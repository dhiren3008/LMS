import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { FormAlert } from '@/components/shared/FormAlert';
import { FormField } from '@/components/shared/FormField';
import { PasswordInput } from '@/components/shared/PasswordInput';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { changeUserPassword } from '@/features/auth/authApi';
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from '@/features/auth/authSchemas';

/** Password update card requiring verification of the current password. */
export function ChangePasswordCard({ userId }: { userId: string }) {
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    mode: 'onTouched',
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const { errors } = form.formState;

  const handleSubmit = async (values: ChangePasswordFormValues) => {
    setStatus(null);
    try {
      await changeUserPassword(userId, values.currentPassword, values.newPassword);
      form.reset();
      setStatus({ type: 'success', message: 'Password changed successfully.' });
    } catch (err) {
      setStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Could not change password.',
      });
    }
  };

  return (
    <Card>
      <CardHeader className="border-b border-border/60 pb-5">
        <CardTitle>Change Password</CardTitle>
        <CardDescription>Verify your current password before setting a new one.</CardDescription>
      </CardHeader>

      <form onSubmit={form.handleSubmit(handleSubmit)} noValidate>
        <CardContent className="space-y-5 pt-5 pb-6">
          <FormAlert message={status?.message ?? null} variant={status?.type ?? 'error'} />

          <FormField
            label="Current Password"
            htmlFor="current-password"
            required
            error={errors.currentPassword?.message}
          >
            <PasswordInput
              id="current-password"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.currentPassword)}
              {...form.register('currentPassword')}
            />
          </FormField>

          <FormField
            label="New Password"
            htmlFor="new-password"
            required
            error={errors.newPassword?.message}
          >
            <PasswordInput
              id="new-password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.newPassword)}
              {...form.register('newPassword')}
            />
          </FormField>

          <FormField
            label="Confirm New Password"
            htmlFor="confirm-new-password"
            required
            error={errors.confirmPassword?.message}
          >
            <PasswordInput
              id="confirm-new-password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.confirmPassword)}
              {...form.register('confirmPassword')}
            />
          </FormField>
        </CardContent>

        <CardFooter className="justify-end">
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Updating...' : 'Update Password'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
