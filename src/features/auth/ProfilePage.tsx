import { useState } from 'react';
import { ArrowLeft, Save } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { Button } from '@/components/ui/button';
import { ChangePasswordCard } from '@/features/auth/ChangePasswordCard';
import { ProfileDetailsCard } from '@/features/auth/ProfileDetailsCard';
import { getRoleHomePath } from '@/features/auth/authUtils';

const PROFILE_FORM_ID = 'profile-details-form';

/** Shared user profile page for Admin, Instructor, and Student. */
export function ProfilePage() {
  const navigate = useNavigate();
  const currentUser = useAppSelector((state) => state.auth.currentUser);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isProfileDirty, setIsProfileDirty] = useState(false);

  if (!currentUser) return null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate(getRoleHomePath(currentUser.role))}
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <p className="text-sm text-muted-foreground">
            Manage your personal details, preferences, and password.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {isProfileDirty && !isSavingProfile && (
            <span className="rounded-full border border-warning/40 bg-warning/15 px-2.5 py-0.5 text-xs font-medium text-foreground">
              Unsaved changes
            </span>
          )}
          <Button
            type="submit"
            form={PROFILE_FORM_ID}
            disabled={!isProfileDirty || isSavingProfile}
          >
            <Save className="h-4 w-4" />
            {isSavingProfile ? 'Saving...' : 'Save profile'}
          </Button>
        </div>
      </div>

      <ProfileDetailsCard
        user={currentUser}
        formId={PROFILE_FORM_ID}
        onSubmittingChange={setIsSavingProfile}
        onDirtyChange={setIsProfileDirty}
      />

      <ChangePasswordCard userId={currentUser.id} />
    </div>
  );
}
