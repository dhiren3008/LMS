import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useAppDispatch } from '@/app/hooks';
import { FormAlert } from '@/components/shared/FormAlert';
import { FormField } from '@/components/shared/FormField';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ProfileIdentityHeader } from '@/features/auth/ProfileIdentityHeader';
import { updateUserProfile } from '@/features/auth/authApi';
import { profileInfoSchema, type ProfileInfoFormValues } from '@/features/auth/authSchemas';
import { setCredentials } from '@/features/auth/authSlice';
import {
  DEFAULT_TIMEZONE,
  DEFAULT_TIMEZONE_LABEL,
  NOTIFICATION_DIGEST_OPTIONS,
} from '@/features/auth/profileOptions';
import type { SafeUser } from '@/types';

const selectClass =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive';

interface ProfileDetailsCardProps {
  user: SafeUser;
  formId: string;
  onSubmittingChange?: (isSubmitting: boolean) => void;
  onDirtyChange?: (isDirty: boolean) => void;
}

function toProfileFormValues(user: SafeUser): ProfileInfoFormValues {
  return {
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    timezone: DEFAULT_TIMEZONE,
    notificationDigest: user.notificationDigest ?? 'instant',
  };
}

/** Profile identity, photo upload, and notification/timezone preferences card. */
export function ProfileDetailsCard({
  user,
  formId,
  onSubmittingChange,
  onDirtyChange,
}: ProfileDetailsCardProps) {
  const dispatch = useAppDispatch();
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const form = useForm<ProfileInfoFormValues>({
    resolver: zodResolver(profileInfoSchema),
    mode: 'onTouched',
    values: toProfileFormValues(user),
  });

  const avatarPreviewUrl = useWatch({ control: form.control, name: 'avatar' });
  const namePreview = useWatch({ control: form.control, name: 'name' });
  const { errors, isSubmitting, isDirty } = form.formState;

  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const handlePhotoChange = (dataUrl: string) => {
    setStatus(null);
    form.setValue('avatar', dataUrl, { shouldValidate: true, shouldDirty: true });
  };

  const handleSubmit = async (values: ProfileInfoFormValues) => {
    setStatus(null);
    try {
      const updatedUser = await updateUserProfile(user.id, values);
      dispatch(setCredentials(updatedUser));
      form.reset(toProfileFormValues(updatedUser));
      setStatus({ type: 'success', message: 'Profile details updated successfully.' });
    } catch (err) {
      setStatus({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Could not update profile. Your inputs have been preserved—please retry.',
      });
    }
  };

  return (
    <Card>
      <ProfileIdentityHeader
        name={namePreview || user.name}
        role={user.role}
        createdAt={user.createdAt}
        avatarUrl={avatarPreviewUrl}
        disabled={isSubmitting}
        onPhotoChange={handlePhotoChange}
        onPhotoError={(message) => setStatus({ type: 'error', message })}
      />

      <form id={formId} onSubmit={form.handleSubmit(handleSubmit)} noValidate>
        <CardContent className="space-y-4 pt-5">
          <FormAlert message={status?.message ?? null} variant={status?.type ?? 'error'} />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Full name" htmlFor="profile-name" required error={errors.name?.message}>
              <Input
                id="profile-name"
                type="text"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.name)}
                {...form.register('name')}
              />
            </FormField>

            <FormField
              label="Email address"
              htmlFor="profile-email"
              required
              error={errors.email?.message}
            >
              <Input
                id="profile-email"
                type="email"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.email)}
                {...form.register('email')}
              />
            </FormField>

            <FormField
              label="Time zone"
              htmlFor="profile-timezone"
              error={errors.timezone?.message}
            >
              <Input
                id="profile-timezone"
                type="text"
                value={DEFAULT_TIMEZONE_LABEL}
                disabled
                readOnly
              />
            </FormField>

            <FormField
              label="Notification digest"
              htmlFor="profile-digest"
              required
              error={errors.notificationDigest?.message}
            >
              <select
                id="profile-digest"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.notificationDigest)}
                className={selectClass}
                {...form.register('notificationDigest')}
              >
                {NOTIFICATION_DIGEST_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
        </CardContent>
      </form>
    </Card>
  );
}
