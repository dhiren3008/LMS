import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { BookOpen, CheckCircle2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { PasswordInput } from '@/components/shared/PasswordInput';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-2 text-center">
          <Link
            to="/"
            className="mx-auto flex items-center gap-2 text-lg font-semibold text-foreground"
          >
            <BookOpen className="h-5 w-5 text-primary" />
            <span>LMS Portal</span>
          </Link>
          <CardTitle className="text-2xl">Reset Password</CardTitle>
          <CardDescription>
            {resetDone
              ? 'Your password has been updated'
              : verifiedUser
                ? `Set a new password for ${verifiedUser.name}`
                : 'Enter your registered email to verify your account'}
          </CardDescription>
        </CardHeader>

        {resetDone ? (
          <CardContent className="space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/15 text-success">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <p className="text-sm text-muted-foreground">
              You can now sign in with your new password.
            </p>
            <Link to="/login" className={buttonVariants({ className: 'w-full' })}>
              Go to Sign In
            </Link>
          </CardContent>
        ) : !verifiedUser ? (
          <form onSubmit={emailForm.handleSubmit(handleVerifyEmail)} noValidate>
            <CardContent className="space-y-4">
              {apiError && (
                <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {apiError}
                </div>
              )}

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
            </CardContent>

            <CardFooter className="flex flex-col gap-3">
              <Button
                type="submit"
                className="w-full"
                disabled={emailForm.formState.isSubmitting}
              >
                {emailForm.formState.isSubmitting ? 'Checking...' : 'Verify Email'}
              </Button>
              <Link
                to="/login"
                className="text-center text-sm text-muted-foreground hover:text-foreground"
              >
                Back to Sign In
              </Link>
            </CardFooter>
          </form>
        ) : (
          <form onSubmit={resetForm.handleSubmit(handleResetPassword)} noValidate>
            <CardContent className="space-y-4">
              {apiError && (
                <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {apiError}
                </div>
              )}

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
            </CardContent>

            <CardFooter className="flex flex-col gap-3">
              <Button
                type="submit"
                className="w-full"
                disabled={resetForm.formState.isSubmitting}
              >
                {resetForm.formState.isSubmitting ? 'Updating...' : 'Update Password'}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setVerifiedUser(null);
                  setApiError(null);
                }}
                className="text-center text-sm text-muted-foreground hover:text-foreground"
              >
                Use a different email
              </button>
            </CardFooter>
          </form>
        )}
      </Card>
    </div>
  );
}
