import { useAppSelector } from '@/app/hooks';
import { ChangePasswordCard } from '@/features/auth/ChangePasswordCard';
import { ProfileDetailsCard } from '@/features/auth/ProfileDetailsCard';

/** Shared user profile page for Admin, Instructor, and Student. */
export function ProfilePage() {
  const currentUser = useAppSelector((state) => state.auth.currentUser);
  if (!currentUser) return null;

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Update your personal details and keep your account secure.
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <ProfileDetailsCard user={currentUser} />
        <ChangePasswordCard userId={currentUser.id} />
      </div>
    </div>
  );
}
