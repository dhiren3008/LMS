import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { FormAlert } from '@/components/shared/FormAlert';
import { PasswordInput } from '@/components/shared/PasswordInput';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AuthShell } from '@/features/auth/AuthShell';
import { resetUserPassword, verifyEmailExists } from '@/features/auth/authApi';
import {
  forgotEmailSchema,
  resetPasswordSchema,
  type ForgotEmailFormValues,
  type ResetPasswordFormValues,
} from '@/features/auth/authSchemas';

export function ForgotPasswordPage() {
  const [verifiedUser, setVerifiedUser] = useState<{ id: string; name: string } | null>(null);
  const [resetDone, setResetDone] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const emailForm = useForm<ForgotEmailFormValues>({
    resolver: zodResolver(forgotEmailSchema),
    defaultValues: { email: '' },
  });

  const resetForm = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const handleVerifyEmail = async (values: ForgotEmailFormValues) => {
    setApiError(null);
    try {
      const user = await verifyEmailExists(values.email);
      setVerifiedUser(user);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Could not verify email.');
    }
  };

  const handleResetPassword = async (values: ResetPasswordFormValues) => {
    if (!verifiedUser) return;
    setApiError(null);
    try {
      await resetUserPassword(verifiedUser.id, values.newPassword);
      setResetDone(true);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Could not reset password.');
    }
  };

  const subtitle = resetDone
    ? 'Your password has been updated.'
    : verifiedUser
      ? `Set a new password for ${verifiedUser.name}.`
      : 'Enter your registered email to verify your account.';

  return (
    <AuthShell title="Reset Password" subtitle={subtitle}>
      {resetDone ? (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/15 text-success">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-sm text-muted-foreground">
            You can now sign in with your new password.
          </p>
          <Link to="/login" className={buttonVariants({ size: 'lg', className: 'w-full' })}>
            Go to Sign In
          </Link>
        </div>
      ) : !verifiedUser ? (
        <form onSubmit={emailForm.handleSubmit(handleVerifyEmail)} className="space-y-4" noValidate>
          <FormAlert message={apiError} />

          <div className="space-y-1.5">
            <Label htmlFor="email">Registered Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              {...emailForm.register('email')}
            />
            {emailForm.formState.errors.email && (
              <p className="text-xs text-destructive">
                {emailForm.formState.errors.email.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={emailForm.formState.isSubmitting}
          >
            {emailForm.formState.isSubmitting ? 'Checking...' : 'Verify Email'}
          </Button>

          <p className="text-center text-sm">
            <Link to="/login" className="text-muted-foreground hover:text-foreground">
              Back to Sign In
            </Link>
          </p>
        </form>
      ) : (
        <form onSubmit={resetForm.handleSubmit(handleResetPassword)} className="space-y-4" noValidate>
          <FormAlert message={apiError} />

          <div className="space-y-1.5">
            <Label htmlFor="newPassword">New Password</Label>
            <PasswordInput
              id="newPassword"
              placeholder="At least 6 characters"
              {...resetForm.register('newPassword')}
            />
            {resetForm.formState.errors.newPassword && (
              <p className="text-xs text-destructive">
                {resetForm.formState.errors.newPassword.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">Confirm New Password</Label>
            <PasswordInput
              id="confirmPassword"
              placeholder="Re-enter your new password"
              {...resetForm.register('confirmPassword')}
            />
            {resetForm.formState.errors.confirmPassword && (
              <p className="text-xs text-destructive">
                {resetForm.formState.errors.confirmPassword.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={resetForm.formState.isSubmitting}
          >
            {resetForm.formState.isSubmitting ? 'Updating...' : 'Update Password'}
          </Button>

          <p className="text-center text-sm">
            <button
              type="button"
              onClick={() => {
                setVerifiedUser(null);
                setApiError(null);
              }}
              className="text-muted-foreground hover:text-foreground"
            >
              Use a different email
            </button>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
