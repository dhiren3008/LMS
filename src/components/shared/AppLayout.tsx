import { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Compass,
  FileCheck2,
  LayoutDashboard,
  ListChecks,
  Menu,
  TrendingUp,
  User,
  Users,
} from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { cn } from 'cn';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { NotificationBell } from '@/components/shared/NotificationBell';
import { SidebarContent, type NavItem } from '@/components/shared/SidebarContent';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { logout } from '@/features/auth/authSlice';
import { getRoleHomePath } from '@/features/auth/authUtils';
import { fetchNotifications } from '@/features/notifications/notificationsSlice';

const PAGE_TITLES: Record<string, string> = {
  '/admin': 'Admin Dashboard',
  '/admin/courses': 'Course Management',
  '/admin/courses/new': 'Create Course',
  '/admin/users': 'Users & Role Access',
  '/admin/enrollments': 'Enrollments',
  '/admin/reports': 'Reports & Analytics',
  '/instructor': 'Instructor Dashboard',
  '/instructor/courses': 'My Courses',
  '/instructor/quizzes': 'Assessment & Quiz Manager',
  '/instructor/quizzes/new': 'Create Quiz Assessment',
  '/instructor/submissions': 'Submissions & Assignments',
  '/instructor/progress': 'Student Progress Tracker',
  '/student': 'Student Dashboard',
  '/student/quizzes': 'Quizzes & Assignments',
  '/courses': 'Browse Courses',
  '/profile': 'My Profile',
  '/notifications': 'Notifications Center',
};

function getPageTitle(pathname: string): string {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  if (pathname.startsWith('/admin/courses/') && pathname.endsWith('/edit')) {
    return 'Edit Course';
  }
  if (
    (pathname.startsWith('/admin/courses/') || pathname.startsWith('/instructor/courses/')) &&
    pathname.endsWith('/content')
  ) {
    return 'Course Content';
  }
  if (pathname.startsWith('/instructor/quizzes/') && pathname.endsWith('/edit')) {
    return 'Edit Quiz Assessment';
  }
  if (pathname.startsWith('/admin/users/') && pathname.endsWith('/edit')) {
    return 'Edit User Account';
  }
  if (pathname.startsWith('/admin/users/')) {
    return 'User Details';
  }
  if (pathname.startsWith('/courses/')) {
    return 'Course Details';
  }
  if (pathname.startsWith('/student/quizzes/') && pathname.includes('/results/')) {
    return 'Quiz Results';
  }
  if (pathname.startsWith('/student/quizzes/')) {
    return 'Quiz Assessment';
  }
  return 'Skillify';
}

/** Responsive application shell with desktop sidebar, mobile drawer, and top bar. */
export function AppLayout() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const currentUser = useAppSelector((state) => state.auth.currentUser);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const userId = currentUser?.id;

  useEffect(() => {
    if (userId) {
      dispatch(fetchNotifications(userId));
    }
  }, [dispatch, userId]);

  if (!currentUser) return null;

  const dashboardPath = getRoleHomePath(currentUser.role);
  const pageTitle = getPageTitle(pathname);

  const navItems: NavItem[] =
    currentUser.role === 'admin'
      ? [
          { label: 'Overview', to: dashboardPath, icon: LayoutDashboard, end: true },
          { label: 'Courses', to: '/admin/courses', icon: BookOpen },
          { label: 'Users & Roles', to: '/admin/users', icon: Users },
          { label: 'Enrollments', to: '/admin/enrollments', icon: ClipboardList },
          { label: 'Reports & CSV', to: '/admin/reports', icon: BarChart3 },
          { label: 'Profile', to: '/profile', icon: User },
        ]
      : currentUser.role === 'instructor'
        ? [
            { label: 'Dashboard', to: dashboardPath, icon: LayoutDashboard, end: true },
            { label: 'My Courses', to: '/instructor/courses', icon: BookOpen },
            { label: 'Quizzes', to: '/instructor/quizzes', icon: ListChecks },
            { label: 'Submissions', to: '/instructor/submissions', icon: FileCheck2 },
            { label: 'Student progress', to: '/instructor/progress', icon: TrendingUp },
            { label: 'Profile', to: '/profile', icon: User },
          ]
        : [
            { label: 'Dashboard', to: dashboardPath, icon: LayoutDashboard, end: true },
            { label: 'Browse Courses', to: '/courses', icon: Compass },
            { label: 'Quizzes & tasks', to: '/student/quizzes', icon: ListChecks },
            { label: 'Profile', to: '/profile', icon: User },
          ];

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'relative hidden shrink-0 border-r border-sidebar-border transition-all duration-200 md:sticky md:top-0 md:block md:h-screen',
          sidebarCollapsed ? 'w-16' : 'w-64',
        )}
      >
        <SidebarContent
          user={currentUser}
          dashboardPath={dashboardPath}
          navItems={navItems}
          collapsed={sidebarCollapsed}
          onLogout={handleLogout}
        />
        <button
          type="button"
          onClick={() => setSidebarCollapsed((prev) => !prev)}
          className="absolute -right-3 top-5 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-sm transition-colors hover:bg-muted"
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-foreground/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 shadow-xl">
            <SidebarContent
              user={currentUser}
              dashboardPath={dashboardPath}
              navItems={navItems}
              onLogout={handleLogout}
              onNavigate={() => setMobileMenuOpen(false)}
              onCloseMobile={() => setMobileMenuOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-border bg-card px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-2 text-foreground hover:bg-muted md:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell />
            <StatusBadge status={currentUser.role} />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
