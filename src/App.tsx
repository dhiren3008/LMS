import { useEffect, useRef } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { AppLayout } from '@/components/shared/AppLayout';
import { ProtectedRoute } from '@/components/shared/ProtectedRoute';
import { InstructorSubmissionsPage } from '@/features/assignments/InstructorSubmissionsPage';
import { InstructorQuizzesPage } from '@/features/quizzes/InstructorQuizzesPage';
import { QuizBuilderPage } from '@/features/quizzes/QuizBuilderPage';
import { StudentQuizPlayerPage } from '@/features/quizzes/StudentQuizPlayerPage';
import { StudentQuizResultsPage } from '@/features/quizzes/StudentQuizResultsPage';
import { StudentQuizzesPage } from '@/features/quizzes/StudentQuizzesPage';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { ProfilePage } from '@/features/auth/ProfilePage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { verifySession } from '@/features/auth/authSlice';
import { CourseCatalogSection } from '@/features/courses/CourseCatalogSection';
import { CourseDetailsPage } from '@/features/courses/CourseDetailsPage';
import { CourseContentPage } from '@/features/courses/CourseContentPage';
import { CourseFormPage } from '@/features/courses/CourseFormPage';
import { ManageCoursesPage } from '@/features/courses/ManageCoursesPage';
import { AdminDashboardPage } from '@/features/dashboards/AdminDashboardPage';
import { InstructorDashboardPage } from '@/features/dashboards/InstructorDashboardPage';
import { StudentDashboardPage } from '@/features/dashboards/StudentDashboardPage';
import { EditUserPage } from '@/features/users/EditUserPage';
import { ManageEnrollmentsPage } from '@/features/enrollments/ManageEnrollmentsPage';
import { NotificationsPage } from '@/features/notifications/NotificationsPage';
import { StudentProgressPage } from '@/features/progress/StudentProgressPage';
import { ManageUsersPage } from '@/features/users/ManageUsersPage';
import { UserDetailsPage } from '@/features/users/UserDetailsPage';
import { ReportsPage } from '@/features/reports/ReportsPage';

function App() {
  const dispatch = useAppDispatch();
  const isInitializing = useAppSelector((state) => state.auth.isInitializing);
  const didVerifyRef = useRef(false);

  useEffect(() => {
    if (didVerifyRef.current) return;
    didVerifyRef.current = true;

    if (isInitializing) {
      dispatch(verifySession());
    }
  }, [dispatch, isInitializing]);

  return (
    <Routes>
      {/* Root & Public routes */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Admin routes */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route element={<AppLayout />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/courses" element={<ManageCoursesPage />} />
          <Route path="/admin/courses/new" element={<CourseFormPage />} />
          <Route path="/admin/courses/:courseId/edit" element={<CourseFormPage />} />
          <Route path="/admin/courses/:courseId/content" element={<CourseContentPage />} />
          <Route path="/admin/users" element={<ManageUsersPage />} />
          <Route path="/admin/users/:userId" element={<UserDetailsPage />} />
          <Route path="/admin/users/:userId/edit" element={<EditUserPage />} />
          <Route path="/admin/enrollments" element={<ManageEnrollmentsPage />} />
          <Route path="/admin/reports" element={<ReportsPage />} />
        </Route>
      </Route>

      {/* Instructor routes */}
      <Route element={<ProtectedRoute allowedRoles={['instructor']} />}>
        <Route element={<AppLayout />}>
          <Route path="/instructor" element={<InstructorDashboardPage />} />
          <Route path="/instructor/courses" element={<ManageCoursesPage />} />
          <Route path="/instructor/courses/:courseId/content" element={<CourseContentPage />} />
          <Route path="/instructor/quizzes" element={<InstructorQuizzesPage />} />
          <Route path="/instructor/quizzes/new" element={<QuizBuilderPage />} />
          <Route path="/instructor/quizzes/:quizId/edit" element={<QuizBuilderPage />} />
          <Route path="/instructor/submissions" element={<InstructorSubmissionsPage />} />
          <Route path="/instructor/progress" element={<StudentProgressPage />} />
        </Route>
      </Route>

      {/* Student routes */}
      <Route element={<ProtectedRoute allowedRoles={['student']} />}>
        <Route element={<AppLayout />}>
          <Route path="/student" element={<StudentDashboardPage />} />
          <Route path="/student/quizzes" element={<StudentQuizzesPage />} />
          <Route path="/student/quizzes/:quizId" element={<StudentQuizPlayerPage />} />
          <Route
            path="/student/quizzes/:quizId/results/:attemptId"
            element={<StudentQuizResultsPage />}
          />
          <Route path="/courses" element={<CourseCatalogSection />} />
          <Route path="/courses/:courseId" element={<CourseDetailsPage />} />
        </Route>
      </Route>

      {/* Shared authenticated routes (all roles) */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
