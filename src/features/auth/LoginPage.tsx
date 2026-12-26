import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { FormAlert } from '@/components/shared/FormAlert';
import { FormField } from '@/components/shared/FormField';
import { PasswordInput } from '@/components/shared/PasswordInput';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AuthShell } from '@/features/auth/AuthShell';
import { loginUser } from '@/features/auth/authApi';
import { loginSchema, type LoginFormValues } from '@/features/auth/authSchemas';
import { setCredentials } from '@/features/auth/authSlice';
import { getRoleHomePath } from '@/features/auth/authUtils';

const QUICK_FILL_USERS = [
  { label: 'Admin', email: 'admin@lms.com' },
  { label: 'Instructor', email: 'instructor@lms.com' },
  { label: 'Student', email: 'student@lms.com' },
] as const;

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, currentUser } = useAppSelector((state) => state.auth);
  const [apiError, setApiError] = useState<string | null>(null);
  const [selectedDemo, setSelectedDemo] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  });

  if (isAuthenticated && currentUser) {
    return <Navigate to={getRoleHomePath(currentUser.role)} replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setApiError(null);
    try {
      const user = await loginUser(values.email, values.password);
      dispatch(setCredentials(user));
      navigate(getRoleHomePath(user.role), { replace: true });
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
    }
  };

  const handleQuickFill = (email: string) => {
    setApiError(null);
    setSelectedDemo(email);
    setValue('email', email, { shouldValidate: true });
    setValue('password', 'password123', { shouldValidate: true });
  };

  return (
    <AuthShell
      activeTab="login"
      title="Welcome to Skillify"
      subtitle="Sign in to access your courses, or register a new learner account."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormAlert message={apiError} />

        <FormField label="Email" htmlFor="email" required error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            {...register('email')}
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="password"
          required
          error={errors.password?.message}
          labelRight={
            <Link to="/forgot-password" className="text-xs font-medium text-primary hover:underline">
              Forgot password?
            </Link>
          }
        >
          <PasswordInput
            id="password"
            placeholder="••••••••"
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            {...register('password')}
          />
        </FormField>

        <Button type="submit" className="w-full gap-2" size="lg" disabled={isSubmitting}>
          <span>{isSubmitting ? 'Signing in...' : 'Sign In'}</span>
          {!isSubmitting && <ArrowRight className="h-4 w-4" />}
        </Button>

        <div className="border-t border-border pt-4">
          <p className="mb-2 text-xs font-medium text-muted-foreground">Role-based quick fill</p>
          <div className="grid grid-cols-3 gap-2">
            {QUICK_FILL_USERS.map((item) => {
              const isSelected = selectedDemo === item.email;
              return (
                <Button
                  key={item.email}
                  type="button"
                  variant={isSelected ? 'secondary' : 'outline'}
                  size="sm"
                  className={isSelected ? 'border-primary text-primary' : ''}
                  onClick={() => handleQuickFill(item.email)}
                >
                  {item.label}
                </Button>
              );
            })}
          </div>
        </div>
      </form>
    </AuthShell>
  );
}
