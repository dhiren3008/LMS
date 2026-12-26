import { useCallback } from 'react';
import { ArrowLeft, Calendar, Mail, Pencil } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { UserDetailsCourses } from '@/features/users/UserDetailsCourses';
import { getUserDetails } from '@/features/users/usersApi';
import { useAsyncData } from '@/hooks/useAsyncData';

/** Admin View User Details page showing identity, role, status, and Instructor/Student courses. */
export function UserDetailsPage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();

  const fetchDetails = useCallback(() => {
    if (!userId) return Promise.reject(new Error('Missing user ID'));
    return getUserDetails(userId);
  }, [userId]);

  const { data, loading, error, reload } = useAsyncData(
    fetchDetails,
    'Could not load user details. Make sure json-server is running.',
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <Card className="h-32 animate-pulse bg-card" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="h-56 animate-pulse bg-card" />
          <Card className="h-56 animate-pulse bg-card" />
        </div>
      </div>
    );
  }

  if (error || !data) {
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

  const { user, instructorCourses, studentEnrollments } = data;

  return (
    <div className="space-y-6">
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
          <h2 className="text-lg font-semibold text-foreground sm:text-xl">{user.name}</h2>
        </div>

        <Button
          type="button"
          className="gap-1.5"
          onClick={() => navigate(`/admin/users/${user.id}/edit`)}
        >
          <Pencil className="h-4 w-4" />
          Edit user
        </Button>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <UserAvatar name={user.name} src={user.avatar} size="md" />
            <div className="min-w-0 space-y-1">
              <h3 className="truncate text-lg font-semibold text-foreground">{user.name}</h3>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{user.email}</span>
              </p>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                <span>Joined {new Date(user.createdAt).toLocaleDateString()}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={user.role} />
            <StatusBadge status={user.active ? 'active' : 'inactive'} />
          </div>
        </CardContent>
      </Card>

      <UserDetailsCourses
        instructorCourses={instructorCourses}
        studentEnrollments={studentEnrollments}
      />
    </div>
  );
}
