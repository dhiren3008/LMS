# Previous Phases Summary (`previous_phase.md`)

> [!NOTE]
> **How to use this file in a new chat:**
> Paste or reference `@[previous_phase.md]` alongside `@[lms_phase_plan.md]` when starting a new chat.
> **Standard Instructions for Every New Chat:**
> 1. Follow all 12 Ground Rules in `lms_phase_plan.md` (beginner-friendly, step-by-step, explain *why* before writing, no duplicate/complex code, reuse existing helpers/types/components, 3 states + double-click guard, Zod `z.infer`, etc.).
> 2. Read this file first so you know exactly what was already built, which files/exports exist, and how everything connects—without re-exploring from scratch.
> 3. Work one small step at a time, and at the end of the phase, append that phase's summary to this file.

---

## Phase 1: Foundation, `db.json`, & First Render Deploy (Completed)

### What We Built & How It Works
1. **Packages & Styling (`package.json`, `src/index.css`)**
   - Installed React 19, TypeScript, Vite, `react-router-dom`, `axios`, `@reduxjs/toolkit`, `react-redux`, `react-hook-form`, `zod`, `@hookform/resolvers`, `recharts`, `lucide-react`, `json-server`, Tailwind CSS v4 (`@tailwindcss/vite`), and Shadcn UI (`button`, `card` in `src/components/ui/`).
   - Configured the **Electric Violet** theme once in `src/index.css` using CSS custom properties and `@theme inline` tokens (`--primary: #7C3AED`, `--sidebar: #1E1B4B`, `--background: #FAF5FF`, `--card: #FFFFFF`, `--border: #E9D5FF`, plus `--success`, `--warning`, `--destructive`).

2. **Folder Structure (`src/`)**
   - `api/` — shared Axios client
   - `app/` — Redux store and typed hooks
   - `components/ui/` — Shadcn UI primitives (`button.tsx`, `card.tsx`)
   - `components/shared/` — reusable app components (empty, ready for Phase 2+)
   - `features/` — feature folders (`auth`, `courses`, `learning`, `quizzes`, `assignments`, `dashboards`, `certificates`, `reports`)
   - `hooks/` — shared custom hooks
   - `types/` — single source of truth for `db.json` TypeScript types

3. **Shared Data Layer (`db.json`, `src/types/index.ts`, `src/api/client.ts`)**
   - `db.json` defines all 17 collections (`users`, `categories`, `courses`, `modules`, `lessons`, `enrollments`, `payments`, `lessonProgress`, `bookmarks`, `quizzes`, `questions`, `quizAttempts`, `assignments`, `submissions`, `certificates`, `notifications`, `activities`) and is seeded with 1 Admin (`admin@lms.com`), 1 Instructor (`instructor@lms.com`), 1 Student (`student@lms.com`), 2 categories (`cat-1`, `cat-2`), and 2 published courses (`course-1`, `course-2`).
   - `src/types/index.ts` exports all TypeScript interfaces and union types (`UserRole`, `CourseStatus`, `CourseLevel`, `QuestionType`, `User`, `Category`, `Course`, `Module`, `Lesson`, `Enrollment`, `Payment`, `LessonProgress`, `Bookmark`, `Quiz`, `QuestionOption`, `Question`, `QuizAttempt`, `Assignment`, `Submission`, `Certificate`, `Notification`, `Activity`).
   - `src/api/client.ts` exports `apiClient`, an Axios instance using `import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '' : 'http://localhost:3001')`.

4. **Redux, Routing & Hooks (`src/app/`, `src/main.tsx`, `src/App.tsx`, `src/hooks/useDebounce.ts`)**
   - `src/app/store.ts` configures the Redux Toolkit store (`reducer: {}` ready for slices) and exports `RootState` and `AppDispatch`.
   - `src/app/hooks.ts` exports typed `useAppDispatch` and `useAppSelector`.
   - `src/main.tsx` wraps `<App />` in `<Provider store={store}>` and `<BrowserRouter>`.
   - `src/App.tsx` defines `<Routes>` with `/` pointing to `HomePage`.
   - `src/hooks/useDebounce.ts` exports `useDebounce<T>(value, delay = 300)`.

5. **Initial Feature & Deploy Setup (`src/features/courses/`, `package.json`)**
   - `src/features/courses/coursesApi.ts` exports `getPublishedCourses()` using `apiClient`.
   - `src/features/courses/HomePage.tsx` fetches published courses on mount with loading skeleton, error + retry button, and course cards.
   - `package.json` includes `dev` (`vite`), `server` (`json-server db.json --port 3001`), `build` (`tsc -b && vite build`), and `start` (`json-server db.json --host 0.0.0.0 --port ${PORT:-3001} --static ./dist`) for Render deployment.

---

## Phase 2: Authentication, Roles, Profile & App Layout (Completed)

### What We Built & How It Works
1. **Branding & UI Primitives (`index.html`, `src/components/ui/`)**
   - Branded the app as **Skillify** in `index.html` (`<title>Skillify</title>`), auth screens, and `AppLayout`.
   - Added Shadcn UI primitives `input.tsx` and `label.tsx` in `src/components/ui/` (and configured `eslint.config.js` to allow Shadcn variant exports in `src/components/ui/**`).

2. **Auth Types, API Helpers & Zod Schemas (`src/types/index.ts`, `src/features/auth/`)**
   - `src/types/index.ts`: Added `SafeUser = Omit<User, 'password'>` so passwords are never stored in Redux or `localStorage`.
   - `src/features/auth/authApi.ts`: Exports `loginUser`, `registerStudent`, `verifyEmailExists`, `resetUserPassword`, `fetchUserById`, `updateUserProfile`, and `changeUserPassword` using `apiClient`, `toSafeUser`, and `assertActiveUser` (blocks deactivated accounts).
   - `src/features/auth/authSchemas.ts`: Single source of truth for Zod schemas and `z.infer` types (`loginSchema`, `registerSchema`, `forgotEmailSchema`, `resetPasswordSchema`, `profileInfoSchema`, `changePasswordSchema`).
   - `src/features/auth/authUtils.ts`: Exports `getRoleHomePath(role)` (`admin` → `/admin`, `instructor` → `/instructor`, `student` → `/student`).

3. **Auth Redux Slice & Startup Verification (`src/features/auth/authSlice.ts`, `src/app/store.ts`, `src/App.tsx`)**
   - `authSlice.ts` stores `currentUser`, `isAuthenticated`, and `isInitializing`, synced with `localStorage` (`lms_auth_user`).
   - Exports `setCredentials`, `logout`, and `verifySession` thunk (`GET /users/:id` on app startup in `App.tsx` to confirm the saved user still exists and is `active`).
   - Registered `auth: authReducer` in `src/app/store.ts`.

4. **Shared Reusable Components (`src/components/shared/`)**
   - `ProtectedRoute.tsx`: Waits for `isInitializing`, redirects unauthenticated users to `/login`, and redirects wrong roles to `getRoleHomePath(currentUser.role)`.
   - `AppLayout.tsx`: Responsive shell with desktop sidebar, mobile slide-out drawer, top bar (user name, `StatusBadge`, Logout), and `<Outlet />`. Sidebar links: `Dashboard`, `Profile` (`/profile`), `Browse Courses` (`/courses`). Brand logo links to the user's role dashboard.
   - `StatusBadge.tsx`: Reusable role/status pill (`admin`, `instructor`, `student`, `active`, `inactive`, `draft`, `published`, `passed`, `failed`, `late`, `graded`).
   - `PasswordInput.tsx`: Password input with show/hide eye toggle.
   - `FormAlert.tsx`: Reusable error/success alert banner.

5. **Auth Pages, Profile & Starter Dashboards (`src/features/auth/`, `src/features/dashboards/`, `src/features/courses/`)**
   - `AuthShell.tsx`: Shared header, centered card with `Sign In` / `Create Account` tabs, and footer used by `LoginPage.tsx`, `RegisterPage.tsx`, and `ForgotPasswordPage.tsx`.
   - `LoginPage.tsx`: Email/password login + role-based quick-fill buttons (`Admin`, `Instructor`, `Student`).
   - `RegisterPage.tsx`: Student-only registration with unique email check.
   - `ForgotPasswordPage.tsx`: 2-step email verification + password reset.
   - `ProfilePage.tsx`: Two separate forms on `/profile` — **Profile Details** (`name`, `avatar` URL with initials fallback) and **Change Password** (requires `currentPassword`).
   - `StarterDashboard.tsx`, `AdminDashboardPage.tsx`, `InstructorDashboardPage.tsx`, `StudentDashboardPage.tsx`: Starter role dashboards.
   - `CourseCatalogSection.tsx`: Renders published courses on `/courses` inside `AppLayout` (`HomePage.tsx` was removed; `/` and `*` redirect to `/login`).

### Verification
- `npm run build` (`tsc -b && vite build`) and `npm run lint` passed with **0 errors and 0 warnings**.

---

## Phase 3: Course Management & Shared UI (Completed Scope)

> [!NOTE]
> **Scope adjustments requested by user:** Categories CRUD (Step 4) and Course Content/Lessons Builder (Steps 7–8) were skipped/removed for now, and `Browse Courses` (`/courses`) was removed from Admin (kept for Student and Instructor).

### What We Built & How It Works
1. **Collapsible Layout & Role-Based Navigation (`src/components/shared/AppLayout.tsx`, `SidebarContent.tsx`, `UserAvatar.tsx`)**
   - `SidebarContent.tsx`: Reusable sidebar with **Skillify** brand + role console subtitle (`Admin Console`, `Instructor Console`, `Student Portal`), nav links, and pinned user footer (`UserAvatar` with initials fallback + Logout button). Supports `collapsed` icon-rail mode (`w-64` ↔ `w-16`).
   - `AppLayout.tsx`: Responsive shell with a `<` / `>` collapse toggle attached to the right edge of the desktop sidebar, mobile slide-out drawer, and dynamic page title + role `StatusBadge` in the top header.
   - Admin sidebar shows `Overview` (`/admin`), `Courses` (`/admin/courses`), and `Profile` (`/profile`); Student & Instructor keep `Dashboard`, `Browse Courses` (`/courses`), and `Profile`. `StarterDashboard.tsx` links Admins to `/admin/courses`.

2. **Shared Reusable Building Blocks (`src/components/shared/`, `src/hooks/`, `src/lib/`)**
   - `ConfirmDialog.tsx`: Modal confirmation dialog (`default` / `destructive`) with Escape/backdrop close, `isLoading` submit guard, and inline error display.
   - `FileInput.tsx`: Browser-validated file picker checking allowed extensions and max size (`maxSizeMB`) before reading as a `dataUrl` (`SelectedFileInfo`).
   - `FilterBar.tsx`: Search input (with clear button), configurable `<select>` filter dropdowns (`FilterConfig`), and optional summary text.
   - `Pagination.tsx`: Page indicator (`Page X of Y (Z total ...)`) and `Previous` / `Next` controls.
   - `DataTable.tsx`: Reusable table card (`DataTableColumn<T>`) with loading skeleton rows, empty state, error + retry state, and integrated `Pagination`.
   - `CourseCard.tsx`: Reusable course card supporting catalogue mode (thumbnail + fallback icon, category/level pill, `Free` / formatted price, optional `showStatus` badge) and enrolled-with-progress mode (`progressPercent` bar).
   - `FormField.tsx`: Shared form field wrapper rendering `<Label>` with a red `*` indicator when `required`, optional `labelRight` slot, and inline `role="alert"` error message.
   - `FormAlert.tsx`: Extended with `'info'` alongside `'error'` and `'success'`.
   - `ErrorStateCard.tsx`: Reusable error banner card with `Retry` and optional `Back` button.
   - `src/hooks/useAsyncData.ts`: Shared data-fetching hook returning `{ data, loading, error, reload }` with unmount safety.
   - `src/lib/validations.ts`: Centralized Zod helpers (`requiredText`, `emailField`, `passwordField`, `optionalHttpUrl`, `optionalImageSource`, `nonNegativeNumber`, `PASSWORD_MISMATCH_MESSAGE`), reused across `authSchemas.ts` and `courseSchemas.ts`. Updated all auth & profile forms to use `FormField` (`required` `*`, `mode: 'onTouched'`, `aria-invalid`).

3. **Course Catalogue & Admin Course Management (`src/features/courses/`, `src/App.tsx`)**
   - `CourseCatalogSection.tsx`: Uses `useAsyncData`, `ErrorStateCard`, and `CourseCard` to render published courses on `/courses` (restricted to `student` and `instructor` in `App.tsx`).
   - `coursesApi.ts`: Exports `getPublishedCourses`, `getCourseManagementData` (enriches courses with category, instructor, and computed module/lesson/published/draft counts), `deleteCourse`, `getCourseFormOptions` (reusing `toSafeUser` from `authApi.ts`), `getCourseById`, `createCourse`, and `updateCourse`.
   - `courseSchemas.ts`: Single source of truth `courseFormSchema` + `CourseFormValues` (`z.infer`) covering title, description, thumbnail, category, subcategory, Free/Paid pricing, level, status, and instructor.
   - `ManageCoursesPage.tsx` & `courseTableColumns.tsx` (`/admin/courses`): Search (`useDebounce`), category/level/pricing `FilterBar`, `DataTable` with `Pagination`, `+ Create course`, Edit, and Delete (`ConfirmDialog`).
   - `CourseFormPage.tsx`, `CourseDetailsCard.tsx`, & `CourseSidebarPanel.tsx` (`/admin/courses/new` and `/admin/courses/:courseId/edit`): 2-column Create/Edit Course layout with `Save as draft` / `Save & publish` header actions, cascading category/subcategory selects, Free/Paid radio pills, `Course Thumbnail` (`FileInput` upload + URL input + preview), `Publishing Status` toggle, and `Danger Zone` delete (`ConfirmDialog`).

### Verification
- `npm run build` (`tsc -b && vite build`) and `npm run lint` (`eslint .`) passed with **0 errors and 0 warnings**.



## Admin Console — Users & Roles (Completed Scope)

> [!NOTE]
> **Scope adjustments requested by user:** Focusing on Admin Console first. Skipped `Invite user`, `Active Session` column, and `Controls` column (`Manage role`, `Revoke session`, `Resend link`). Unified account status to `Active` / `Inactive` (`User.active`).

### What We Built & How It Works
1. **Shared Reusable Components (`src/components/shared/StatCard.tsx`, `StatusBadge.tsx`, `AppLayout.tsx`)**
   - `StatCard.tsx`: Reusable KPI card supporting `title`, `value`, `icon`, `subtitle`, `isLoading` skeleton, `active` ring, and optional `onClick` filter behavior using Electric Violet tokens.
   - `StatusBadge.tsx`: Added `'completed'` status pill (`bg-success/15 text-success border-success/30`).
   - `AppLayout.tsx`: Added `Users & Roles` (`/admin/users`, `Users` icon) to Admin navigation and dynamic header titles for `/admin/users`, `/admin/users/:userId` (`User Details`), and `/admin/users/:userId/edit` (`Edit User Account`).

2. **Users Data Layer & Schemas (`src/features/users/usersApi.ts`, `userSchemas.ts`, `db.json`)**
   - `userSchemas.ts`: Exports `editUserSchema` and `EditUserFormValues` (`z.infer`) reusing `requiredText` and `emailField` from `src/lib/validations.ts`.
   - `usersApi.ts`: Exports `getUsersManagementData`, `getUserAccountById`, `getUserDetails` (computes Instructor course student counts and Student enrollment progress `%` from `courses`, `enrollments`, `lessons`, and `lessonProgress`), `updateUserAccount` (enforces self-lockout protection and unique email check), and `deleteUserAccount` (blocks self-deletion and blocks deleting instructors assigned to courses).
   - `db.json`: Seeded with 9 users across `admin`, `instructor`, and `student` roles (`active` and `inactive`) plus 3 sample enrollments for pagination, filtering, and User Details verification.

3. **Users & Roles Pages & Routing (`src/features/users/`, `src/App.tsx`)**
   - `ManageUsersPage.tsx` & `userTableColumns.tsx` (`/admin/users`): 3 real-data `StatCard`s (`Admins`, `Instructors`, `Students` with click-to-filter), debounced name/email search + Role & Status `FilterBar`, `DataTable` with `Pagination` (`PAGE_SIZE = 5`), `View` / `Edit` / `Delete` actions, and `ConfirmDialog` delete guard.
   - `UserDetailsPage.tsx` & `UserDetailsCourses.tsx` (`/admin/users/:userId`): Displays user profile card alongside **Assigned Courses (Instructor)** and **Enrolled Courses (Student)** cards.
   - `EditUserPage.tsx` (`/admin/users/:userId/edit`): 2-card layout (`User Identity & Role` + `Remove User` Danger Zone) with self-edit lock notice, `setCredentials` Redux sync when editing own Admin profile, preserved form input on API error (`FormAlert`), and `ConfirmDialog` delete.
   - `src/App.tsx`: Added `/admin/users`, `/admin/users/:userId`, and `/admin/users/:userId/edit` inside `<ProtectedRoute allowedRoles={['admin']} />`.

### Verification
- `npm run build` (`tsc -b && vite build`) and `npm run lint` (`eslint .`) passed with **0 errors and 0 warnings**.



---

## Admin Console — Enrollments (Completed Scope)

> [!NOTE]
> **Scope adjustments requested by user:** Focusing on Admin Console Enrollments only, aligned with Instructors and Students without adding unused Student/Instructor pages or extra code.

### What We Built & How It Works
1. **Shared Building Blocks (`src/lib/id.ts`, `src/components/shared/ModalDialog.tsx`, `ConfirmDialog.tsx`)**
   - Added `src/lib/id.ts` exporting `DbCollection`, `COLLECTION_ID_PREFIXES`, `computeNextPrefixedId`, and `generateNextId` to generate sequential `max + 1` IDs (`student-5`, `course-3`, `enroll-7`, `pay-7`, `act-1`, `notif-1`, etc.) across all 17 `db.json` collections; wired into `authApi.ts`, `coursesApi.ts`, and `enrollmentsApi.ts`.
   - Extracted `ModalDialog` (`src/components/shared/ModalDialog.tsx`) for accessible modal backdrop, Escape-key close, and header layout, reused by `ConfirmDialog` and `EnrollStudentModal`.

2. **Enrollments Data Layer & Schemas (`src/features/enrollments/enrollmentsApi.ts`, `enrollmentSchemas.ts`, `db.json`)**
   - `enrollmentSchemas.ts`: Exports `enrollStudentSchema` and `EnrollStudentFormValues` (`z.infer`) reusing `requiredText` from `src/lib/validations.ts`.
   - `enrollmentsApi.ts`: Exports `getEnrollmentsManagementData` (enriches `enrollments` with `student`, `course`, `instructor`, `paymentLabel`, and `state`), `filterEnrollmentRows`, `enrollStudentByAdmin` (verifies active `student`, `published` course, and duplicate `(userId, courseId)` guard, then writes `enrollments`, optional `payments`, `activities`, and student `notifications` to `db.json`), and `removeEnrollment` (deletes the enrollment and its linked `payments`).
   - `db.json`: Seeded 6 realistic enrollments and matching payment records across active students and published courses.

3. **Enrollments Ledger & Modal (`src/features/enrollments/`, `AppLayout.tsx`, `App.tsx`)**
   - `ManageEnrollmentsPage.tsx`, `enrollmentTableColumns.tsx`, & `enrollmentFilters.ts` (`/admin/enrollments`): Displays `Enrollment ID`, clickable `Student` (`/admin/users/:userId`), clickable `Course` (`/admin/courses/:courseId/edit`) with clickable `Instructor` (`/admin/users/:instructorId`) subtitle, `Payment`, `State` (`StatusBadge`), and `Remove` action (`ConfirmDialog`), plus debounced search and `State` / `Course` / `Instructor` `FilterBar` with `Pagination` (`PAGE_SIZE = 5`).
   - `EnrollStudentModal.tsx`: Modal dialog built on `ModalDialog` using React Hook Form + Zod (`mode: 'onTouched'`, `FormField`, `FormAlert`) that restricts choices to active students and published courses, disables already-enrolled courses for the selected student, previews the assigned instructor & price, and lets Admins choose between recording payment or applying a comp/free override on paid courses.
   - `AppLayout.tsx` & `App.tsx`: Added `Enrollments` (`/admin/enrollments`, `ClipboardList` icon) to Admin navigation and `<ProtectedRoute allowedRoles={['admin']} />`.

### Verification
- `npm run build` (`tsc -b && vite build`) and `npm run lint` (`eslint .`) passed with **0 errors and 0 warnings**.



---

## Reusable Profile Upgrade — Admin First (Completed Scope)

> [!NOTE]
> **Scope adjustments requested by user:** Built for Admin profile first while keeping one shared `/profile` route reused across all roles (`admin`, `instructor`, `student`). Kept `Profile Details` + `Change Password`, skipped `Active Sessions` to avoid fake/unpersisted session data, and locked profile/UI time zone to Indian Standard Time (`Asia/Kolkata`).

### What We Built & How It Works
1. **IST Single Source of Truth & Date Utility (`src/lib/utils.ts`, `src/features/auth/profileOptions.ts`)**
   - Exported `IST_TIMEZONE` (`'Asia/Kolkata'`) and `formatDateTimeIST(isoDate)` from `src/lib/utils.ts` for consistent IST rendering across `db.json` UTC timestamps.
   - Exported `DEFAULT_TIMEZONE` (`IST_TIMEZONE`), `DEFAULT_TIMEZONE_LABEL` (`'Asia/Kolkata (IST · UTC+05:30)'`), `NOTIFICATION_DIGEST_OPTIONS`, and IST-pinned `formatMemberSince` from `src/features/auth/profileOptions.ts`.

2. **Types, Schemas, & Data Layer (`src/types/index.ts`, `authSchemas.ts`, `authApi.ts`, `authSlice.ts`, `usersApi.ts`, `db.json`)**
   - Added `NotificationDigest` (`'instant' | 'daily' | 'weekly' | 'off'`) and optional `timezone` / `notificationDigest` fields to `User` (and `SafeUser`), normalizing `timezone` to `DEFAULT_TIMEZONE` (`'Asia/Kolkata'`) and `notificationDigest` to `'instant'` in `toSafeUser`, `registerStudent`, and `db.json`.
   - Exported `assertEmailAvailable(email, excludeUserId)` from `authApi.ts` and reused it across `registerStudent`, `updateUserProfile`, and `usersApi.ts` (`updateUserAccount`).
   - Updated `profileInfoSchema` (`name`, `email`, `avatar` via `optionalImageSource`, `timezone: z.literal(DEFAULT_TIMEZONE)`, `notificationDigest`) and `updateUserProfile` to persist all fields to `db.json` and sync Redux + `localStorage` via `setCredentials` (wrapped `localStorage.setItem` in `try/catch` inside `authSlice.ts` to guard against storage quota errors).

3. **Shared File Helper & Avatar Sizing (`src/lib/file.ts`, `src/components/shared/FileInput.tsx`, `UserAvatar.tsx`)**
   - Extracted `SelectedFileInfo` and `validateAndReadFile` into `src/lib/file.ts` and reused it in both `FileInput.tsx` and `ProfileIdentityHeader.tsx` (JPG/PNG/WebP, max `0.5 MB` for profile photos).
   - Added `lg` (`h-14 w-14 text-base`) size support to `UserAvatar.tsx`.

4. **Profile UI & Unsaved-Changes Guard (`src/features/auth/ProfilePage.tsx`, `ProfileDetailsCard.tsx`, `ProfileIdentityHeader.tsx`)**
   - `ProfilePage.tsx`: `max-w-4xl` vertical stack with `<- Back` (via `getRoleHomePath(currentUser.role)`), an `"Unsaved changes"` pill, and `Save profile` button disabled until `isDirty` is true.
   - `ProfileIdentityHeader.tsx` & `ProfileDetailsCard.tsx`: Live `UserAvatar` preview, role `StatusBadge`, IST `Member since <Month Year>`, **`Upload photo`** / **`Remove`** actions, read-only IST `Time zone` input, and editable `Full name`, `Email address`, and `Notification digest` with input preservation and `FormAlert` error handling.

### Verification
- `npm run build` (`tsc -b && vite build`) and `npm run lint` (`eslint .`) passed with **0 errors and 0 warnings**.



---

## Reusable Notifications Center — All Dashboards (Completed Scope)

> [!NOTE]
> **Scope decisions:** Built one shared `/notifications` route and top-right header Bell reused across Admin, Instructor, and Student dashboards. Supports optional `title` (with type fallback), one-way **Mark read** + **Mark all as read**, role-specific filter tabs, and relative/IST timestamps. Admin broadcast/announcement composer remains deferred.

### What We Built & How It Works
1. **Types, Seed Data, & API (`src/types/index.ts`, `enrollmentsApi.ts`, `db.json`, `src/features/notifications/notificationsApi.ts`)**
   - Added `NotificationType` and optional `title?: string` to `Notification`; added `title: 'Course enrollment confirmed'` in `enrollmentsApi.ts`.
   - Seeded `db.json` with 9 realistic notifications (`notif-1`..`notif-9`) across `admin-1`, `instructor-1`, and `student-1`.
   - Exported `getUserNotifications`, `markNotificationRead`, and `markAllNotificationsRead` in `notificationsApi.ts`.

2. **Redux State & Role Config (`notificationsSlice.ts`, `src/app/store.ts`, `notificationConfig.ts`)**
   - `notificationsSlice.ts`: Manages `items`, `status`, `error`, `actionError`, `markingIds`, and `isMarkingAll` with RTK `condition` double-click guards and automatic reset on `logout`; registered as `notifications` in `src/app/store.ts`.
   - `notificationConfig.ts`: Exports `getNotificationMeta`, `getNotificationTabs(role)` (tailored category tabs per role alongside `All` and `Unread`), and `formatNotificationTime` (relative `< 24h`, IST date `>= 24h`, and `fullIST` tooltip via `formatDateTimeIST`).

3. **Header Bell & Notifications Center UI (`NotificationBell.tsx`, `AppLayout.tsx`, `NotificationRow.tsx`, `NotificationsPage.tsx`, `App.tsx`)**
   - `NotificationBell.tsx`: Top-right header icon with live derived unread badge (`9+` cap) navigating to `/notifications`.
   - `AppLayout.tsx`: Dispatches `fetchNotifications(userId)` on login/user change and renders `<NotificationBell />` beside the role `StatusBadge`.
   - `NotificationRow.tsx` & `NotificationsPage.tsx`: Displays unread summary pill, **Mark all as read**, role tabs, loading skeletons, `ErrorStateCard` with retry, `FormAlert` action error banner, and empty states; routed at `/notifications` inside `<ProtectedRoute>`.

### Verification
- `npm run build` (`tsc -b && vite build`) and `npm run lint` (`eslint .`) passed with **0 errors and 0 warnings**.



---

## Admin Console — Overview Dashboard (Completed Scope)

> [!NOTE]
> **Scope decisions:** Built the Admin Overview Dashboard (`/admin`) using real derived metrics from `db.json` and Electric Violet CSS tokens. Deferred `Export CSV` (until Reports & CSV) and omitted unbuilt `Certificates` / `Reports & CSV` sidebar links from `AppLayout`. Because Phase 4 (`lessonProgress`) is not built yet, completion % and **Completion by track** derive from `enrollments.completedAt`.

### What We Built & How It Works
1. **Shared Time Formatter & Seed Data (`src/lib/utils.ts`, `notificationConfig.ts`, `db.json`)**
   - Exported `formatRelativeOrDateIST(isoDate)` in `src/lib/utils.ts` and reused it in `notificationConfig.ts` (`formatNotificationTime`) and `RecentActivitiesCard.tsx`.
   - Enriched `db.json` with multi-month 2026 records across `users` (16), `categories` (6, including 4 parent tracks), `courses` (8, published + draft), `enrollments` (34 unique pairs across Jan–Dec), `payments` (27), and `activities` (8).

2. **Dashboard Data & Aggregation Layer (`src/features/dashboards/adminDashboardApi.ts`)**
   - Exported `getAdminDashboardData()` fetching `users`, `categories`, `courses`, `enrollments`, `payments`, and `activities` via `apiClient` in parallel, stripping passwords with `toSafeUser`, and computing IST-bucketed KPIs, 12-month analytics, track completion %, recent activities, and course enrollment counts.

3. **Dashboard UI Components (`src/features/dashboards/`)**
   - `AdminDashboardPage.tsx`: Uses `useAsyncData(getAdminDashboardData)`, `ErrorStateCard` retry, `Academic Year` badge, and `+ Create course` shortcut (`/admin/courses/new`).
   - `AdminKpiGrid.tsx`: Renders 5 clickable `StatCard`s (**Total students**, **Total instructors**, **Total courses**, **Active enrollments**, **Total revenue**) navigating to `/admin/users`, `/admin/courses`, and `/admin/enrollments`.
   - `EnrollmentAnalyticsCard.tsx` & `enrollmentChartParts.tsx`: Recharts 12-month `BarChart` with `Enrollments` (`totalEnrollments` vs `completions`) and `Revenue` toggle tabs, theme-token tooltip, and computed peak month callout.
   - `RecentActivitiesCard.tsx`: Displays recent `activities` with actor/action formatting, relative/IST timestamps, and a header `View all` link to `/admin/enrollments`.
   - `CompletionByTrackCard.tsx`: Displays parent-category completion progress bars using semantic Electric Violet chart tokens.
   - `DashboardCoursesSection.tsx` & `dashboardCourseColumns.tsx`: Embedded `Course management` preview reusing `FilterBar`, `DataTable`, `StatusBadge`, and `useDebounce` (`Filter by title...`, `All status` / `Published` / `Draft`, 3-per-page pagination, and clickable titles to `/admin/courses/:courseId/edit`).

### Verification
- `npm run build` (`tsc -b && vite build`) and `npm run lint` (`eslint .`) passed with **0 errors and 0 warnings**.




---

## Admin Console — Reports & Analytics (Static CSV Preview)

> [!NOTE]
> **Scope decisions:** Connected `/admin/reports` (`Reports & CSV` in Admin sidebar and `View reports` on Overview) to live `db.json` collections (`users`, `courses`, `enrollments`, `payments`, `quizzes`, `quizAttempts`) while keeping `Export CSV` and `Download full CSV` buttons disabled (`Static preview — CSV export coming soon`) until the CSV download helper is added. Skipped unbuilt `Certificates` sidebar link. Completion % derives from `enrollments.completedAt`, and Quiz Avg shows `—` until Phase 5 `quizAttempts` exist.

### What We Built & How It Works
1. **Reports Data & Aggregation Layer (`src/features/reports/reportsApi.ts`)**
   - Exported `getAdminReportsData()`, `ReportSummaryMetrics`, `CourseReportRow`, `InstructorFilterOption`, and `AdminReportsData`.
   - Fetches `/users`, `/courses`, `/enrollments`, `/payments`, `/quizzes`, and `/quizAttempts` via `apiClient` in parallel, strips passwords with `toSafeUser`, computes IST year, total revenue, avg completion %, optional overall/per-course quiz score %, and active instructor count.

2. **Reports Summary & Breakdown Table (`src/features/reports/`)**
   - `ReportSummaryCards.tsx`: Renders **Revenue & Course Sales**, **Completion & Quiz Scores**, and **Instructor Performance** cards with loading skeletons and disabled `Export CSV` tooltip buttons.
   - `reportTableColumns.tsx`: Exports `REPORT_TABLE_COLUMNS` (`Course` linking to `/admin/courses/:courseId/edit`, `Instructor` linking to `/admin/users/:instructorId`, `Completion`, `Quiz Avg`, `Revenue`) and `filterReportRows`.
   - `ReportsPage.tsx`: Uses `useAsyncData(getAdminReportsData)`, `ErrorStateCard` retry, `useDebounce` + `FilterBar` (search, course status, instructor), `DataTable` (`PAGE_SIZE = 5`), and disabled `Download full CSV` button.

3. **Routing & Cross-Dashboard Navigation (`src/App.tsx`, `src/components/shared/AppLayout.tsx`, `src/features/dashboards/AdminDashboardPage.tsx`)**
   - Added `<Route path="/admin/reports" element={<ReportsPage />} />` inside `<ProtectedRoute allowedRoles={['admin']} />`.
   - Added `Reports & CSV` (`BarChart3`) to Admin `navItems` and `'/admin/reports': 'Reports & Analytics'` to `PAGE_TITLES` in `AppLayout.tsx`.
   - Added `View reports` link to `/admin/reports` in `AdminDashboardPage.tsx`.

### Verification
- `npm run build` (`tsc -b && vite build`) and `npm run lint` (`eslint .`) passed with **0 errors and 0 warnings**.


---

## Instructor Console — Overview Dashboard (Completed Scope)

> [!NOTE]
> **Scope decisions:** Built the Instructor Overview Dashboard (`/instructor`) using live scoped `db.json` metrics and Electric Violet `AppLayout` (kept existing Instructor sidebar links: `Dashboard`, `My Courses`, `Browse Courses`, `Profile` without dead links to unbuilt `Quizzes` / `Submissions` / `Student progress` pages). Upcoming actions (`+ New quiz`, `Create assignment`, `Grade submission`) remain visible as disabled preview buttons with `Coming next` tooltips until Quizzes and Assignments are built.

### What We Built & How It Works
1. **Seed Data & Shared Extensions (`db.json`, `CourseCard.tsx`, `StatusBadge.tsx`, `src/lib/file.ts`, `contentApi.ts`)**
   - Seeded `db.json` with realistic `modules` (6), `lessons` (10), `lessonProgress` (27), `quizzes` (4), `questions` (6), `quizAttempts` (7), `assignments` (3), and `submissions` (5) aligned with existing users, courses, and enrollments.
   - Extended `CourseCard` with optional `progressLabel`, `headerRight`, and `statsText` props (preserving all existing callers).
   - Extended `StatusBadge` with `'on time'`, `'preview'`, and optional `label` prop.
   - Exported `formatFileSize` in `src/lib/file.ts` and `toggleLessonPreview` in `src/features/courses/contentApi.ts`.

2. **Instructor Dashboard Data & Components (`src/features/dashboards/`)**
   - `instructorDashboardApi.ts`: Exports `getInstructorDashboardData(instructorId)` fetching all relevant collections via `apiClient` in parallel, stripping passwords with `toSafeUser`, and computing role-scoped KPIs, course performance metrics, pending submissions, active quizzes, and module lessons.
   - `InstructorDashboardHeader.tsx`: Displays `<N> Assigned Courses` pill, search input (debounced with `useDebounce` in parent), and `+ Add lesson` link to Course Content Builder.
   - `InstructorKpiGrid.tsx`: Reuses `StatCard` for **Assigned courses**, **Enrolled students**, **Avg. quiz pass rate**, and **Pending reviews**.
   - `InstructorCoursePerformance.tsx`: Reuses `CourseCard` (top 2 assigned courses) linking `Manage all modules` to `/instructor/courses` and `Edit lessons` to `/instructor/courses/:courseId/content`.
   - `PendingSubmissionsCard.tsx` & `pendingSubmissionColumns.tsx`: Reuses `DataTable`, `StatusBadge`, `formatFileSize`, and `formatRelativeOrDateIST` with pagination (`PAGE_SIZE = 3`) and disabled preview actions.
   - `ActiveQuizzesCard.tsx` & `ModuleLessonsWidget.tsx`: Displays active quizzes and an interactive module lessons widget (module switcher, Up/Down reordering via `swapPositions`, Free Preview toggle via `toggleLessonPreview`, and `Open builder` link).
   - `InstructorDashboardPage.tsx`: Orchestrates `useAsyncData`, `useDebounce`, `ErrorStateCard` retry, and responsive 8-col / 4-col dashboard layout.

### Verification
- `npm run build` (`tsc -b && vite build`) and `npm run lint` (`eslint .`) passed with **0 errors and 0 warnings**.



---

## Instructor Console — Assignments & Submission Grading (Completed Scope)

> [!NOTE]
> **Scope decisions:** Built one unified `/instructor/submissions` page (`Submissions` in Instructor `AppLayout` sidebar) with **Submissions Queue** and **Assignments** tabs, keeping `AppLayout` lightweight without extra background badge polling. Enabled live `Create assignment` and `Grade submission` modals on both `/instructor/submissions` and `/instructor` Overview (`PendingSubmissionsCard`), persisting marks, feedback, student `'submission'` notifications, and instructor activities to `db.json`.

### What We Built & How It Works
1. **Validation & API Layer (`src/features/assignments/assignmentSchemas.ts`, `assignmentsApi.ts`)**
   - `assignmentSchemas.ts`: Exports `assignmentFormSchema` (`AssignmentFormValues`), `createGradeSubmissionSchema(maxMarks)` (`GradeSubmissionValues`), and IST `datetime-local` converters (`toISTDateTimeLocal`, `istDateTimeLocalToISO`) reusing `requiredText`, `nonNegativeNumber`, and `IST_TIMEZONE`.
   - `assignmentsApi.ts`: Exports `getInstructorAssignmentsData`, `createAssignment`, `updateAssignment`, `deleteAssignmentWithSubmissions`, and `gradeSubmission` with course-ownership scoping, derived `submissionCount` / `pendingCount`, sequential IDs (`generateNextId`), student `'submission'` notifications, and `activities` logging.

2. **Modals, Tables & Unified Page (`src/features/assignments/`, `App.tsx`, `AppLayout.tsx`)**
   - `AssignmentFormModal.tsx` & `GradeSubmissionModal.tsx`: Built on `ModalDialog`, `FormField`, `FormAlert`, `StatusBadge`, `formatFileSize`, and `formatDateTimeIST` using key-based form remounting and error preservation.
   - `SubmissionsKpiGrid.tsx`, `submissionTableColumns.tsx`, `assignmentTableColumns.tsx`, & `InstructorSubmissionsPage.tsx`: Clickable KPI `StatCard`s (`Pending review`, `Late pending`, `Graded`, `Assignments`), `FilterBar` + `useDebounce`, `DataTable` pagination, and `ConfirmDialog` cascade delete warning.
   - Routed `/instructor/submissions` in `App.tsx` and added `Submissions` (`FileCheck2`) + `PAGE_TITLES` entry in `AppLayout.tsx`.

3. **Instructor Overview Live Link-Up (`src/features/dashboards/`)**
   - Unified `instructorDashboardApi.ts` `pendingSubmissions` onto `SubmissionRow` (removing duplicate `PendingSubmissionRow`), updated `pendingSubmissionColumns.tsx` (`getPendingSubmissionColumns`), and wired `AssignmentFormModal`, `GradeSubmissionModal`, `View all` link, and `onMutated={reload}` into `PendingSubmissionsCard.tsx` and `InstructorDashboardPage.tsx`.

### Verification
- `npm run build` (`tsc -b && vite build`) and `npm run lint` (`eslint .`) passed with **0 errors and 0 warnings**.


---

## Instructor Console — Quizzes & Question Builder (Completed Scope)

> [!NOTE]
> **Scope decisions:** Implemented the two-screen Instructor Quiz flow aligned with `db.json` (`Quiz` + `Question` schemas without schema changes): `/instructor/quizzes` (**Assessment & Quiz Manager** with live `< Prev / Next >` Question Preview panel) and `/instructor/quizzes/new` & `/instructor/quizzes/:quizId/edit` (**Create / Edit Quiz Assessment** with Assigned Course, Time Limit, Passing %, Max Attempts, and dynamic Question Builder). Added `Quizzes` to the Instructor `AppLayout` sidebar and enabled live `+ New quiz`, `View all`, and quiz edit links on `/instructor` Overview (`ActiveQuizzesCard`).

### What We Built & How It Works
1. **Validation & API Layer (`src/features/quizzes/quizSchemas.ts`, `quizzesApi.ts`)**
   - `quizSchemas.ts`: Exports `questionFormSchema`, `quizFormSchema`, `QuestionFormValues`, `QuizFormValues`, `getNextOptionId`, and `createEmptyQuestion` reusing `requiredText` and `nonNegativeNumber` (`src/lib/validations.ts`) with `.superRefine` cross-field checks for single/multiple correct answers.
   - `quizzesApi.ts`: Exports `getInstructorQuizzesData` (computes derived `questionCount`, `questionTypeSummary`, `attemptCount`, `passRatePercent`), `getQuizBuilderData`, `saveQuizWithQuestions` (enforces `assertCourseOwnership`, diffs existing/updated/deleted questions, and assigns sequential `q-<n>` IDs via `computeNextPrefixedId` + `activities` logging), and `deleteQuizWithChildren` (cascade-deletes `questions` and `quizAttempts`).

2. **Quiz Manager & Question Builder UI (`src/features/quizzes/`)**
   - `quizTableColumns.tsx`, `QuizQuestionPreviewCard.tsx`, & `InstructorQuizzesPage.tsx`: Course filter + debounced search (`FilterBar` + `useDebounce`), `DataTable` with clickable quiz rows, right-hand question inspector with `--success` highlights, and `ConfirmDialog` cascade delete.
   - `QuizSettingsCard.tsx`, `QuestionBuilderCard.tsx`, & `QuizBuilderPage.tsx`: `useFieldArray` dynamic question builder supporting `single` / `multiple` toggle, add/remove options (`opt-<n>`), green correct-answer toggles, `isSubmitting` guard, and `FormAlert` error preservation.

3. **Routing, Sidebar & Overview Link-Up (`src/App.tsx`, `AppLayout.tsx`, `ActiveQuizzesCard.tsx`)**
   - Added `/instructor/quizzes`, `/instructor/quizzes/new`, and `/instructor/quizzes/:quizId/edit` inside `<ProtectedRoute allowedRoles={['instructor']} />`.
   - Added `Quizzes` (`ListChecks`) to Instructor `navItems` and `PAGE_TITLES` / `getPageTitle` in `AppLayout.tsx`.
   - Enabled `+ New quiz`, `View all`, and clickable quiz links in `ActiveQuizzesCard.tsx`.

### Verification
- `npm run build` (`tsc -b && vite build`) and `npm run lint` (`eslint .`) passed with **0 errors and 0 warnings**.



---

## Instructor Console — Quizzes & Question Builder (Completed Scope)

> [!NOTE]
> **Scope note:** Built the two-screen Instructor Quiz Manager (`/instructor/quizzes`) and Quiz & Question Builder (`/instructor/quizzes/new`, `/instructor/quizzes/:quizId/edit`) reusing existing shared components and `db.json` `quizzes`/`questions`/`quizAttempts` collections, wired to Overview `ActiveQuizzesCard`.

### Key Files
- `src/features/quizzes/`: `quizSchemas.ts`, `quizzesApi.ts`, `quizTableColumns.tsx`, `QuizQuestionPreviewCard.tsx`, `InstructorQuizzesPage.tsx`, `QuizSettingsCard.tsx`, `QuestionBuilderCard.tsx`, `QuizBuilderPage.tsx`.
- Wired in `src/App.tsx`, `src/components/shared/AppLayout.tsx` (`Quizzes`), and `src/features/dashboards/ActiveQuizzesCard.tsx`.

---

## Instructor Console — Student Progress Tracker & Sidebar Cleanup (Completed Scope)

> [!NOTE]
> **Scope decisions:** Removed `Browse Courses` (`/courses`) from the Instructor sidebar and restricted `/courses` to `student` only. Kept `Export progress CSV` disabled as a preview (`CSV export coming in Phase 6`) to match Admin `/admin/reports`. Derived status (`Completed`, `On track`, `Needs attention`) live from `db.json` without storing totals.

### What We Built & How It Works
1. **Data & Derivation Layer (`src/features/progress/studentProgressApi.ts`)**
   - Exports `StudentProgressStatus`, `StudentLessonDetail`, `StudentQuizDetail`, `StudentAssignmentDetail`, `StudentProgressRow`, `StudentProgressData`, and `getInstructorStudentProgress(instructorId)`.
   - Scopes strictly to `course.instructorId === instructorId`, strips passwords via `toSafeUser`, computes `progressPercent`, `quizAvgPercent`, `lastActiveAt`, and status (`completed` if 100% or `completedAt`; `needs_attention` if `< 50%`, `quizAvg < 60%`, or inactive `> 14 days`; else `on_track`), sorted with `needs_attention` first.
2. **Table, Modal & Page (`src/features/progress/`)**
   - `studentProgressColumns.tsx`: Exports `STUDENT_PROGRESS_BADGE_MAP` (single source of truth) and `getStudentProgressColumns` reusing `DataTableColumn`, `UserAvatar`, `StatusBadge`, `Button`, and `formatRelativeOrDateIST`.
   - `StudentProgressDetailModal.tsx`: Reuses `ModalDialog` to display a student's published lessons checklist, quiz attempts/scores, and assignment marks/feedback.
   - `StudentProgressPage.tsx`: Reuses `useAsyncData`, `useDebounce`, `FilterBar` (course, student search, status), `DataTable` (`PAGE_SIZE = 6`), `ErrorStateCard`, `<N> Enrolled` pill, and disabled `Export progress CSV` button.
3. **Routing & Navigation (`src/App.tsx`, `src/components/shared/AppLayout.tsx`)**
   - Removed `Browse Courses` from Instructor sidebar and restricted `/courses` to `allowedRoles={['student']}`.
   - Added `Student progress` (`TrendingUp`) and `PAGE_TITLES` entry `'/instructor/progress': 'Student Progress Tracker'` in `AppLayout.tsx`.
   - Added `/instructor/progress` inside `<ProtectedRoute allowedRoles={['instructor']} />` in `App.tsx`.

### Verification
- `npm run build` (`tsc -b && vite build`) and `npm run lint` (`eslint .`) passed with **0 errors and 0 warnings**.


---

## Student Portal — Overview Dashboard (Completed Scope)

> [!NOTE]
> **Scope decisions:** Built the Student Dashboard Overview (`/student`) matching the user's screenshot with **Skillify** Electric Violet theme tokens and existing sidebar links (`Dashboard`, `Browse Courses`, `Profile` — zero dead links). Unbuilt destinations (`Resume lesson`, `Continue`, `Enroll now`, `Start quiz`, `Upload work`, `View certificate`) remain visible as disabled preview buttons with tooltips until their respective pages are built. Study streak is computed dynamically in IST and hidden when `0`.

### What We Built & How It Works
1. **Seed Data & Data Layer (`db.json`, `src/features/dashboards/studentDashboardApi.ts`)**
   - Seeded 2 realistic bookmarks (`bm-1` on `lesson-3` / `course-1`, `bm-2` on `lesson-8` / `course-2`) for `student-1`.
   - Exported `getStudentDashboardData(userId)` (parallel `Promise.all` fetch across `db.json`, password stripping via `toSafeUser`, `published`-only course/lesson filtering, derived IST study streak, `continueLearning` hero item, 3-state `courses`, `upcomingTasks`, and `bookmarks`) and `toggleLessonBookmark(...)` (using `generateNextId('bookmarks')`).
2. **Header, Hero, Courses Grid & Bottom Cards (`src/features/dashboards/`)**
   - `StudentDashboardHeader.tsx`: `My Learning Portal` heading, derived IST streak pill (hidden at `0`), and search input with clear button.
   - `ContinueLearningCard.tsx`: Thumbnail with `MM:SS` resume timestamp badge, live bookmark toggle (`aria-pressed`, double-click guard), dynamic progress bar, conditional attachment download button, `formatRelativeOrDateIST` auto-saved label, and disabled `Resume lesson` preview button.
   - `CoursesForYouSection.tsx`: Reuses `CourseCard` and `StatusBadge` across `in_progress`, `completed`, and `available` states with `All courses`, `In progress`, `Free`, and dynamic parent-category filter pills (capped at 6 with link to `/courses`).
   - `UpcomingTasksCard.tsx` & `BookmarkedLessonsCard.tsx`: Search-filtered pending quizzes & unsubmitted assignments (IST deadline formatting with overdue highlighting) and bookmarked published lessons with live remove button and double-click guard.
   - `StudentDashboardPage.tsx`: Orchestrates `useAsyncData`, `useDebounce(searchValue, 250)`, `FormAlert`, `ErrorStateCard`, and responsive 12-col layout (`lg:col-span-7` / `lg:col-span-5`).

### Verification
- `npm run build` (`tsc -b && vite build`) and `npm run lint` (`eslint .`) passed with **0 errors and 0 warnings**.



---

## Student Portal — Browse Course Catalog & Self-Enrollment (Completed Scope)

> [!NOTE]
> **Scope decisions:** Upgraded `/courses` to match the user's catalog screenshot using our existing **Skillify** Electric Violet `AppLayout` sidebar (`Dashboard`, `Browse Courses`, `Profile`). Included `All pricing` (`Free` / `Paid`) alongside `All categories` and `All levels` in `FilterBar`. Kept `View details`, `Open course`, and `Continue` disabled with tooltips until Course Details (`/courses/:courseId`) and the Video Learning Player (`src/features/learning/`) are built.

### What We Built & How It Works
1. **Self-Enrollment API (`src/features/enrollments/enrollmentsApi.ts`)**
   - Added `enrollStudentSelf(userId, courseId)` enforcing active `student`, `published` course, and duplicate `(userId, courseId)` guards, generating sequential IDs via `generateNextId`, and persisting `enrollments`, optional `payments` (`amount: course.price` for paid courses), `activities` (`enrolled_course`), and student `'enrollment'` `notifications` to `db.json`.
2. **Simulated Checkout Modal (`src/features/enrollments/StudentCheckoutModal.tsx`)**
   - Built on `ModalDialog`, `FormAlert`, and `Button` with course summary, formatted price, simulated payment notice, error preservation, and double-click guard while submitting.
3. **Catalog Card & Page (`src/features/courses/CatalogCourseCard.tsx`, `CourseCatalogSection.tsx`)**
   - Reused `getStudentDashboardData`, `useAsyncData`, `useDebounce(searchValue, 250)`, `FilterBar`, `CourseCard`, `ConfirmDialog` (free enrollment), `FormAlert`, and `ErrorStateCard`.
   - Renders all 3 screenshot card states (`Available` with live `Enroll now`, `Enrolled` 0%, and `In progress` / `Completed`), refreshes the catalog via `reload()`, and dispatches `fetchNotifications(userId)` so the top-right bell badge updates immediately.

### Verification
- `npm run build` (`tsc -b && vite build`) and `npm run lint` (`eslint .`) passed with **0 errors and 0 warnings**.


---

## Student Portal — Course Details & Syllabus (`/courses/:courseId`) (Completed Scope)

### What We Built & How It Works
1. **Data Layer (`src/features/courses/courseDetailsApi.ts`)**
   - Exports `getStudentCourseDetails(courseId, userId)` reusing `getCourseContent(courseId)` and `toSafeUser`, enforcing `course.status === 'published'`, filtering to `published` lessons only, and deriving `isEnrolled`, `isCompleted`, `completedLessonIds`, `progressPercent`, and `freePreviewCount`.
2. **Syllabus, Preview Modal & Details Page (`src/features/courses/`)**
   - `CourseSyllabusCard.tsx`: Collapsible module accordion (first module open by default) showing lesson lock/completion states, attachment indicators, and clickable `Preview` badges (`StatusBadge status="preview"`) for `isPreview` lessons before enrollment.
   - `LessonPreviewModal.tsx`: Lightweight `ModalDialog` with HTML5 `<video controls playsInline>` for free-preview lessons (does not write `lessonProgress`).
   - `CourseDetailsPage.tsx`: 2-column responsive layout with sticky enrollment summary card, progress bar when enrolled, and reused `ConfirmDialog` (free) / `StudentCheckoutModal` (paid) wired to `enrollStudentSelf` + `fetchNotifications`.
3. **Routing & Link-Ups (`src/App.tsx`, `AppLayout.tsx`, `CatalogCourseCard.tsx`, `CoursesForYouSection.tsx`)**
   - Added `/courses/:courseId` inside `<ProtectedRoute allowedRoles={['student']} />` and `Course Details` header title in `AppLayout.tsx`.
   - Enabled `View details` on `/courses` and `Enroll now` on `/student` to navigate to `/courses/:courseId`.

### Verification
- `npm run build` (`tsc -b && vite build`) and `npm run lint` (`eslint .`) passed with **0 errors and 0 warnings**.


---

## Student Portal — Quizzes & Assignments (Completed Scope)

> [!NOTE]
> **Scope decisions:** Skipped the Video Learning Player for now to build the 3-route **Student Quizzes & Assignments** flow aligned with the user's screenshots without changing the `db.json` schema. Enforced `.pdf, .doc, .docx, .zip, .txt` up to `2 MB` via shared `FileInput` for assignment uploads. Added `Quizzes & tasks` to the Student sidebar without dead links to unbuilt `Bookmarks` or `Certificates`.

### What We Built & How It Works
1. **Data Layer (`src/features/quizzes/studentQuizzesApi.ts`)**
   - Exports `getStudentQuizzesHubData`, `getQuizPlayerData` (start or resume active attempt), `saveQuizAnswers`, `submitQuizAttempt` (duplicate-submit guard, auto-scoring for `single` & `multiple`, `'quiz_result'` notification & activity), `getQuizResultsData` (derived `correctCount`, `timeTakenSeconds`, per-question feedback), and `submitStudentAssignment` (`version` increment & `isLate` flag).
2. **Hub & Assignment Uploads (`src/features/quizzes/StudentQuizzesPage.tsx`, `StudentAssignmentPanel.tsx`)**
   - 2-column layout listing enrolled course quizzes (`Start quiz` / `Resume quiz` / `Retake quiz` / `View results`) alongside **Assignment submissions** (`FileInput`, double-click guard, version & late/on-time/graded `StatusBadge`, marks & instructor feedback).
3. **Quiz Player & Results (`QuestionNavigatorCard.tsx`, `StudentQuizPlayerPage.tsx`, `StudentQuizResultsPage.tsx`)**
   - Refresh-safe countdown derived strictly from `expiresAt - Date.now()` with auto-submit at `0s`, auto-save answers to `db.json`, numbered **Question Navigator**, `ConfirmDialog` manual submit, and Redux `fetchNotifications(userId)` refresh.
   - Results page displays Final Score (`passed` / `failed`), Correct Answers, Time Taken, Submission Lock, and green/red Question Feedback comparing `Your answer` vs `Correct answer`.
4. **Routing, Sidebar & `/student` Link-Up (`src/App.tsx`, `AppLayout.tsx`, `UpcomingTasksCard.tsx`)**
   - Registered `/student/quizzes`, `/student/quizzes/:quizId`, and `/student/quizzes/:quizId/results/:attemptId` under `<ProtectedRoute allowedRoles={['student']} />`.
   - Added `Quizzes & tasks` (`ListChecks`) and header titles to `AppLayout.tsx`.
   - Enabled `Start quiz` and `Upload work` links in `UpcomingTasksCard.tsx`.

### Verification
- `npm run build` (`tsc -b && vite build`) and `npm run lint` (`eslint .`) passed with **0 errors and 0 warnings**.


### Review Fixes & Admin/Instructor Sync
- `src/hooks/useAsyncData.ts`: Surfaces intentional domain `Error.message` values (keeping generic fallback for Axios/network errors).
- `src/features/quizzes/studentQuizzesApi.ts`: Added in-flight request deduplication for `getQuizPlayerData` (prevents React 19 Strict Mode duplicate `quizAttempts`), blocked retaking passed quizzes via direct URL, and wired `'submission'` notifications to `course.instructorId` on student assignment upload.
- `src/features/quizzes/QuizQuestionCard.tsx` & `StudentQuizPlayerPage.tsx`: Split question card out with `aria-pressed`, added `submittingRef` double-submit guard, synchronously seeded/merged `answersRef` before countdown auto-submit, and surfaced top-level auto-submit `FormAlert` when `ConfirmDialog` is closed.
- `src/features/quizzes/StudentAssignmentPanel.tsx`: Reset `FileInput` visually after upload via `key`, added submission download/view link, and passed `studentName`.
- `src/features/dashboards/RecentActivitiesCard.tsx`: Added proper icons and verbs for `enrolled_course`, `completed_quiz`, `submitted_assignment`, `graded_submission`, `created_quiz`, and `updated_quiz`.
- Verified `npm run build` and `npm run lint` pass with **0 errors and 0 warnings**.
