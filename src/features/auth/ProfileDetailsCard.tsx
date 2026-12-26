import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useAppDispatch } from '@/app/hooks';
import { FormAlert } from '@/components/shared/FormAlert';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { UserAvatar } from '@/components/shared/UserAvatar';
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
import { updateUserProfile } from '@/features/auth/authApi';
import { profileInfoSchema, type ProfileInfoFormValues } from '@/features/auth/authSchemas';
import { setCredentials } from '@/features/auth/authSlice';
import type { SafeUser } from '@/types';

/** Profile name & avatar update card with live avatar preview. */
export function ProfileDetailsCard({ user }: { user: SafeUser }) {
  const dispatch = useAppDispatch();
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const form = useForm<ProfileInfoFormValues>({
    resolver: zodResolver(profileInfoSchema),
    values: { name: user.name, avatar: user.avatar },
  });

  const avatarPreviewUrl = useWatch({ control: form.control, name: 'avatar' });
  const namePreview = useWatch({ control: form.control, name: 'name' });

  const handleSubmit = async (values: ProfileInfoFormValues) => {
    setStatus(null);
    try {
      const updatedUser = await updateUserProfile(user.id, values);
      dispatch(setCredentials(updatedUser));
      setStatus({ type: 'success', message: 'Profile details updated successfully.' });
    } catch (err) {
      setStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Could not update profile.',
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <UserAvatar
              name={namePreview || user.name}
              src={avatarPreviewUrl}
              size="md"
              className="border border-border"
            />
            <div>
              <CardTitle>Profile Details</CardTitle>
              <CardDescription>{user.email}</CardDescription>
            </div>
          </div>
          <StatusBadge status={user.role} />
        </div>
      </CardHeader>

      <form onSubmit={form.handleSubmit(handleSubmit)} noValidate>
        <CardContent className="space-y-4">
          <FormAlert message={status?.message ?? null} variant={status?.type ?? 'error'} />

          <div className="space-y-1.5">
            <Label htmlFor="profile-name">Full Name</Label>
            <Input id="profile-name" type="text" {...form.register('name')} />
            {form.formState.errors.name && (
              <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-avatar">Avatar URL (optional)</Label>
            <Input
              id="profile-avatar"
              type="url"
              placeholder="https://example.com/avatar.jpg"
              {...form.register('avatar')}
            />
            {form.formState.errors.avatar && (
              <p className="text-xs text-destructive">{form.formState.errors.avatar.message}</p>
            )}
          </div>
        </CardContent>

        <CardFooter className="pt-4">
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Saving...' : 'Save Changes'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
