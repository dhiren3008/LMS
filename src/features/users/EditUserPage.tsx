import { useCallback, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, UserCheck } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { FormAlert } from '@/components/shared/FormAlert';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { setCredentials } from '@/features/auth/authSlice';
import { editUserSchema, type EditUserFormValues } from '@/features/users/userSchemas';
import {
  deleteUserAccount,
  getUserAccountById,
  updateUserAccount,
} from '@/features/users/usersApi';
import { useAsyncData } from '@/hooks/useAsyncData';

const selectClass =
  'h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-destructive';

/** Admin Edit User Account page matching the User Identity & Role + Danger Zone layout. */
export function EditUserPage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector((state) => state.auth.currentUser);
  const isSelf = Boolean(userId && currentUser?.id === userId);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchUser = useCallback(() => {
    if (!userId) return Promise.reject(new Error('Missing user ID'));
    return getUserAccountById(userId);
  }, [userId]);

  const { data: user, loading, error, reload } = useAsyncData(
    fetchUser,
    'Could not load user account. Make sure json-server is running.',
  );

  const initialValues = useMemo<EditUserFormValues>(
    () => ({
      name: user?.name ?? '',
      email: user?.email ?? '',
      role: user?.role ?? 'student',
      status: user?.active === false ? 'inactive' : 'active',
    }),
    [user],
  );

  const form = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserSchema),
    mode: 'onTouched',
    values: initialValues,
  });

  const watchedName = useWatch({ control: form.control, name: 'name' });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = async (values: EditUserFormValues) => {
    if (!userId) return;
    setSubmitError(null);
    try {
      const updated = await updateUserAccount(userId, values, currentUser?.id);
      if (isSelf) {
        dispatch(setCredentials(updated));
      }
      navigate('/admin/users');
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Failed to save user account. Your inputs have been preserved—please retry.',
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!userId) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteUserAccount(userId, currentUser?.id);
      navigate('/admin/users');
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Failed to delete user. Please try again.',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Card className="h-64 animate-pulse bg-card" />
        <Card className="h-28 animate-pulse bg-card" />
      </div>
    );
  }

  if (error || !user) {
    return (
      <ErrorStateCard
        title="Unable to Load User"
        message={error ?? 'User not found.'}
        onRetry={reload}
        backLabel="Users & Roles"
        onBack={() => navigate('/admin/users')}
      />
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate('/admin/users')}
            className="gap-1.5 px-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Users & Roles
          </Button>
          <span className="text-muted-foreground">/</span>
          <h2 className="text-lg font-semibold text-foreground sm:text-xl">
            Edit User: {watchedName || user.name}
          </h2>
        </div>

        <Button type="submit" disabled={isSubmitting} className="gap-1.5">
          <UserCheck className="h-4 w-4" />
          {isSubmitting ? 'Saving...' : 'Save user account'}
        </Button>
      </div>

      <div className="mx-auto max-w-3xl space-y-5">
        <FormAlert message={submitError} variant="error" />
        {isSelf && (
          <FormAlert
            variant="info"
            message="You are editing your own Admin account. Role and account status are locked to prevent self-lockout."
          />
        )}

        <Card>
          <CardHeader>
            <CardTitle>User Identity & Role</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField label="Full name" htmlFor="user-name" required error={errors.name?.message}>
              <Input
                id="user-name"
                aria-invalid={Boolean(errors.name)}
                {...form.register('name')}
              />
            </FormField>

            <FormField
              label="Email address"
              htmlFor="user-email"
              required
              error={errors.email?.message}
            >
              <Input
                id="user-email"
                type="email"
                aria-invalid={Boolean(errors.email)}
                {...form.register('email')}
              />
            </FormField>

            <FormField label="Assigned role" htmlFor="user-role" required error={errors.role?.message}>
              <select
                id="user-role"
                disabled={isSelf}
                className={selectClass}
                aria-invalid={Boolean(errors.role)}
                {...form.register('role')}
              >
                <option value="admin">Admin — Full console access</option>
                <option value="instructor">Instructor — Course & grading access</option>
                <option value="student">Student — Learning portal access</option>
              </select>
            </FormField>

            <FormField
              label="Account status"
              htmlFor="user-status"
              required
              error={errors.status?.message}
            >
              <select
                id="user-status"
                disabled={isSelf}
                className={selectClass}
                aria-invalid={Boolean(errors.status)}
                {...form.register('status')}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </FormField>
          </CardContent>
        </Card>

        <Card className="border-destructive/40">
          <CardContent className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-destructive">Remove User</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Permanently deletes this user account from the platform. Instructors with assigned
                courses must be reassigned first.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={isSelf}
              onClick={() => {
                setDeleteError(null);
                setDeleteOpen(true);
              }}
              className="shrink-0 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
            >
              Delete user
            </Button>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete user account?"
        description={`Are you sure you want to delete "${watchedName || user.name}" (${user.email})? This action cannot be undone.`}
        confirmLabel="Delete user"
        variant="destructive"
        isLoading={isDeleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => !isDeleting && setDeleteOpen(false)}
      />
    </form>
  );
}
