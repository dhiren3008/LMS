# Skillify — Learning Management System (LMS)

A role-based Learning Management System built with **React**, **TypeScript**, **Vite**, **Tailwind CSS + Shadcn UI**, **Redux Toolkit**, **React Hook Form + Zod**, **Recharts**, and **`json-server`** (`db.json`).

---

## Development Approach & Current Status

Rather than implementing every role simultaneously phase-by-phase, development follows a **dashboard-by-dashboard** approach (Shared Core → Admin Panel → Instructor Panel → Student Portal):

- **Shared Core (Auth, Layout, Profile, Notifications):** ✅ Completed
- **Admin Panel:** 🟡 Nearly Complete — Overview, Courses, Modules & Lessons, Users & Roles, Enrollments, and Reports & Analytics (static CSV preview) are done; **only Certificates and client-side CSV download remain**
- **Instructor Panel:** 🟡 In Progress — Assigned Courses & Course Content Builder are done; Dashboard metrics, Quizzes, and Assignment Grading remain
- **Student Portal:** ⏳ Pending — Course Catalogue, Profile, and Notifications are ready; Learning Portal, Video Progress, Quizzes, Assignments, and Certificates remain

---

## Progress Overview by Role

| Area | Completed | Remaining |
| :--- | :--- | :--- |
| **Shared Core** | Auth (Login, Register, Forgot Password), Session Verification, `ProtectedRoute`, Responsive `AppLayout`, Reusable UI (`DataTable`, `FilterBar`, `Pagination`, `StatCard`, `ModalDialog`, `ConfirmDialog`, `CourseCard`, `FileInput`), Profile (`/profile`), Notifications Center (`/notifications` + Header Bell) | — |
| **Admin Panel** | Overview Dashboard (`/admin`), Course Management (`/admin/courses`), Modules & Lessons Builder (`/admin/courses/:courseId/content`), Users & Roles (`/admin/users`), Enrollments Ledger (`/admin/enrollments`), Reports & Analytics (`/admin/reports`) | **Certificates** (issuance/templates + `/verify/:code`), **CSV Download Helper** (wire `.csv` export onto `/admin/reports`) |
| **Instructor Panel** | My Assigned Courses (`/instructor/courses`), Modules & Lessons Builder (`/instructor/courses/:courseId/content`), Browse Courses (`/courses`) | **Instructor Dashboard** (`/instructor` metrics & pending queue), **Quiz Builder**, **Assignments & Submission Grading** |
| **Student Portal** | Browse Published Courses (`/courses`), Profile (`/profile`), Notifications (`/notifications`) | **Student Dashboard** (`/student`), **Course Details & Checkout**, **Video Learning Player** (`lastSecond` resume, progress %, bookmarks), **Quiz Player**, **Assignment Submissions**, **Certificates** |

---

## Completed Features

### 1. Shared Foundation, Auth & Profile
- **Authentication (`/login`, `/register`, `/forgot-password`):** Role-based login with quick-fill demo buttons, student registration with unique email validation, 2-step in-app password reset, Redux Toolkit + `localStorage` persistence, and startup session verification.
- **Role-Protected Layout:** Collapsible desktop sidebar, mobile drawer, top bar with role `StatusBadge`, and `ProtectedRoute` guards for `admin`, `instructor`, and `student`.
- **Profile (`/profile`):** Shared across all roles with avatar upload/validation (`0.5 MB` JPG/PNG/WebP), IST (`Asia/Kolkata`) timezone display, notification digest preference, unsaved-changes guard, and password change.
- **Notifications Center (`/notifications` + Header Bell):** Live unread badge (`9+` cap), role-specific filter tabs, IST/relative timestamps, and one-way **Mark read** / **Mark all as read** via Redux.

### 2. Admin Panel (Nearly Complete)
- **Overview Dashboard (`/admin`):**
  - 5 clickable KPI cards (Total students, Total instructors, Total courses, Active enrollments, Total revenue).
  - 12-month Recharts **Enrollments vs. Revenue** analytics bar chart.
  - **Completion by Track** progress bars and **Recent Activities** feed.
  - Embedded searchable **Course Management** preview table.
- **Course Management (`/admin/courses`, `/admin/courses/new`, `/admin/courses/:courseId/edit`):**
  - Searchable, filterable, paginated table (category, level, pricing).
  - 2-column Create/Edit form with thumbnail upload/URL preview, Free/Paid pricing, Draft/Published toggle, instructor assignment, and delete confirmation.
- **Course Content Builder (`/admin/courses/:courseId/content`):**
  - Create, edit, delete, and reorder (Up/Down) **Modules** and **Lessons** (video URL, attachment metadata, free preview & publish toggles) persisted to `db.json`.
- **Users & Roles (`/admin/users`, `/admin/users/:userId`, `/admin/users/:userId/edit`):**
  - Role KPI filter cards, debounced search, pagination, User Details view (assigned/enrolled courses + computed progress), and Account Edit with self-lockout and assigned-instructor delete guards.
- **Enrollments Ledger (`/admin/enrollments`):**
  - Searchable/filterable ledger linked to Students, Courses, and Instructors.
  - **Enroll Student** modal with duplicate enrollment guard, recorded payment or free/comp override, activity + notification logging, and enrollment removal.
- **Reports & Analytics (`/admin/reports`):**
  - Connected to live `db.json` collections (`users`, `courses`, `enrollments`, `payments`, `quizzes`, `quizAttempts`) and linked from the Admin sidebar (`Reports & CSV`) and Overview (`View reports`).
  - 3 summary cards (**Revenue & Course Sales**, **Completion & Quiz Scores**, **Instructor Performance**) with static `Export CSV` placeholders.
  - Searchable, filterable (status, instructor), paginated **Course & instructor breakdown** table with clickable links to Course Edit and User Details.

### 3. Instructor & Student Features Completed So Far
- **Instructor Course Content:** Instructors can view their assigned courses (`/instructor/courses`) and manage Modules & Lessons (`/instructor/courses/:courseId/content`) with ownership checks.
- **Course Catalogue (`/courses`):** Students and Instructors can browse published courses.
- **Starter Dashboards:** `/instructor` and `/student` currently render a placeholder `StarterDashboard` until their full widgets are built.

---

## Remaining Features

### 1. Admin Panel (Remaining Items)
- **Certificates:** Certificate generation/management and public `/verify/:code` verification route.
- **CSV Download Helper:** Wire reusable client-side `.csv` file export onto the static `Export CSV` and `Download full CSV` buttons on `/admin/reports`.
- *(Note: Category CRUD is deferred; categories are currently seeded in `db.json`.)*

### 2. Instructor Panel
- **Instructor Dashboard (`/instructor`):** Assigned courses count, enrolled students count, average completion rate, and pending assignment submissions to grade.
- **Quiz Builder:** Create timed quizzes per course with single/multiple-choice questions, pass %, and max attempts.
- **Assignments & Grading:** Create assignments with deadlines/max marks and grade student submissions with marks and feedback.

### 3. Student Portal
- **Student Dashboard (`/student`):** Enrolled courses with progress bars, upcoming deadlines, and quick resume links.
- **Course Details & Self-Enrollment:** Syllabus view with previewable lessons and simulated checkout (`enrollments` + `payments`).
- **Learning Player:** Collapsible module sidebar, HTML5 video player with `lastSecond` resume (`lessonProgress`), computed course progress %, lesson bookmarks, and attachment downloads.
- **Quiz Player & Assignments:** Refresh-safe timed quiz attempts with auto-scoring, assignment file uploads with late flagging & version history, and **Certificate PDF download** upon completion.
