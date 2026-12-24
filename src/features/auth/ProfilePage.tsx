import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { FormAlert } from '@/components/shared/FormAlert';
import { PasswordInput } from '@/components/shared/PasswordInput';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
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
import { changeUserPassword, updateUserProfile } from '@/features/auth/authApi';
import {
  changePasswordSchema,
  profileInfoSchema,
  type ChangePasswordFormValues,
  type ProfileInfoFormValues,
} from '@/features/auth/authSchemas';
import { setCredentials } from '@/features/auth/authSlice';

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

interface StatusBanner {
  type: 'success' | 'error';
  message: string;
}

export function ProfilePage() {
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector((state) => state.auth.currentUser);
  const [profileStatus, setProfileStatus] = useState<StatusBanner | null>(null);
  const [passwordStatus, setPasswordStatus] = useState<StatusBanner | null>(null);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);

  const profileForm = useForm<ProfileInfoFormValues>({
    resolver: zodResolver(profileInfoSchema),
    values: {
      name: currentUser?.name ?? '',
      avatar: currentUser?.avatar ?? '',
    },
  });

  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const avatarPreviewUrl = useWatch({ control: profileForm.control, name: 'avatar' }).trim();
  const namePreview = useWatch({ control: profileForm.control, name: 'name' });
  const avatarFailed = failedAvatarUrl === avatarPreviewUrl;

  if (!currentUser) return null;

  const handleProfileSubmit = async (values: ProfileInfoFormValues) => {
    setProfileStatus(null);
    try {
      const updatedUser = await updateUserProfile(currentUser.id, values);
      dispatch(setCredentials(updatedUser));
      setProfileStatus({ type: 'success', message: 'Profile details updated successfully.' });
    } catch (err) {
      setProfileStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Could not update profile.',
      });
    }
  };

  const handlePasswordSubmit = async (values: ChangePasswordFormValues) => {
    setPasswordStatus(null);
    try {
      await changeUserPassword(currentUser.id, values.currentPassword, values.newPassword);
      passwordForm.reset();
      setPasswordStatus({ type: 'success', message: 'Password changed successfully.' });
    } catch (err) {
      setPasswordStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Could not change password.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Profile</h1>
        <p className="text-sm text-muted-foreground">
          Update your personal details and keep your account secure.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile Info Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {avatarPreviewUrl && !avatarFailed ? (
                  <img
                    src={avatarPreviewUrl}
                    alt={namePreview || currentUser.name}
                    onError={() => setFailedAvatarUrl(avatarPreviewUrl)}
                    className="h-12 w-12 rounded-full border border-border object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">
                    {getInitials(namePreview || currentUser.name)}
                  </div>
                )}
                <div>
                  <CardTitle>Profile Details</CardTitle>
                  <CardDescription>{currentUser.email}</CardDescription>
                </div>
              </div>
              <StatusBadge status={currentUser.role} />
            </div>
          </CardHeader>

          <form onSubmit={profileForm.handleSubmit(handleProfileSubmit)} noValidate>
            <CardContent className="space-y-4">
              <FormAlert
                message={profileStatus?.message ?? null}
                variant={profileStatus?.type ?? 'error'}
              />

              <div className="space-y-1.5">
                <Label htmlFor="profile-name">Full Name</Label>
                <Input id="profile-name" type="text" {...profileForm.register('name')} />
                {profileForm.formState.errors.name && (
                  <p className="text-xs text-destructive">
                    {profileForm.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-avatar">Avatar URL (optional)</Label>
                <Input
                  id="profile-avatar"
                  type="url"
                  placeholder="https://example.com/avatar.jpg"
                  {...profileForm.register('avatar')}
                />
                {profileForm.formState.errors.avatar && (
                  <p className="text-xs text-destructive">
                    {profileForm.formState.errors.avatar.message}
                  </p>
                )}
              </div>
            </CardContent>

            <CardFooter className="pt-4">
              <Button type="submit" disabled={profileForm.formState.isSubmitting}>
                {profileForm.formState.isSubmitting ? 'Saving...' : 'Save Changes'}
              </Button>
            </CardFooter>
          </form>
        </Card>

        {/* Change Password Card */}
        <Card>
          <CardHeader>
            <CardTitle>Change Password</CardTitle>
            <CardDescription>
              Verify your current password before setting a new one.
            </CardDescription>
          </CardHeader>

          <form onSubmit={passwordForm.handleSubmit(handlePasswordSubmit)} noValidate>
            <CardContent className="space-y-4">
              <FormAlert
                message={passwordStatus?.message ?? null}
                variant={passwordStatus?.type ?? 'error'}
              />

              <div className="space-y-1.5">
                <Label htmlFor="current-password">Current Password</Label>
                <PasswordInput
                  id="current-password"
                  autoComplete="current-password"
                  {...passwordForm.register('currentPassword')}
                />
                {passwordForm.formState.errors.currentPassword && (
                  <p className="text-xs text-destructive">
                    {passwordForm.formState.errors.currentPassword.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="new-password">New Password</Label>
                <PasswordInput
                  id="new-password"
                  autoComplete="new-password"
                  {...passwordForm.register('newPassword')}
                />
                {passwordForm.formState.errors.newPassword && (
                  <p className="text-xs text-destructive">
                    {passwordForm.formState.errors.newPassword.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirm-new-password">Confirm New Password</Label>
                <PasswordInput
                  id="confirm-new-password"
                  autoComplete="new-password"
                  {...passwordForm.register('confirmPassword')}
                />
                {passwordForm.formState.errors.confirmPassword && (
                  <p className="text-xs text-destructive">
                    {passwordForm.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </CardContent>

            <CardFooter className="pt-4">
              <Button type="submit" disabled={passwordForm.formState.isSubmitting}>
                {passwordForm.formState.isSubmitting ? 'Updating...' : 'Update Password'}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
