# LMS Detailed Phase-Wise Build Plan

**Stack:** React + TypeScript (Vite) · React Router · Tailwind CSS + Shadcn UI · Redux Toolkit · Axios · React Hook Form + Zod · Recharts · `json-server` (`db.json`) · Render

---

## Ground Rules (Copy This Into Every New Chat)

1. **Beginner-friendly & step-by-step:** Build one small feature block at a time. Explain the concept and *why* we use it before writing it. Simple, readable code over clever abstractions.
2. **No unnecessary or duplicate code:** Always check if a component, hook, API helper, or Zod schema already exists before creating a new one.
3. **Consistent data layer:** All API calls go through one shared Axios instance. All `db.json` collection names and TypeScript types live in one shared `types/` folder.
4. **Deploy-ready:** Keep configuration in environment variables where needed, ensure `json-server` + Vite build work together for Render, and keep `db.json` seeded with realistic starter data.
5. **Requirement guardrails:**
   - Save progress, enrollments, quiz attempts, and submissions to `db.json` (never only in Redux).
   - Never reset a form if an API call fails—show an error message so the user keeps their typed input.
   - Check role & ownership in routes and UI actions.
6. **Clean file separation from day one:** Keep `App.tsx` strictly for routing. Always place pages and feature API helpers directly in `src/features/<feature>/` and reusable components in `src/components/shared/` (never put temporary page UI inside `App.tsx`).
7. **No raw API calls inside components:** Always wrap `apiClient` calls in typed helper functions inside `src/features/<feature>/` (e.g., `authApi.ts`, `coursesApi.ts`)—never hardcode endpoint strings inside JSX components.
8. **One source of truth for validation & types:** Derive form types from Zod schemas using `z.infer<typeof schema>` so validation rules and TypeScript types never drift apart.
9. **Handle 3 states + double-click guard:** Every async view must handle loading, error (with retry or preserved form input), and success states. Disable mutating buttons (`Enroll`, `Submit`, `Delete`) while submitting.
10. **Never store derived data:** Compute values like course progress %, completion rates, and enrollment counts from `lessonProgress` / `enrollments` instead of storing duplicate totals in `db.json` or Redux.
11. **Keep state where it belongs:** Use Redux only for global app state (auth session, notifications). Keep page lists, search inputs, modals, and forms in local component state or custom hooks.
12. **Keep components focused & small:** If a component grows past ~150 lines or repeats logic/JSX, split it into a smaller sub-component or shared helper.

---

## Color Theme: Electric Violet (Define Once in CSS/Tailwind Variables)

Use these exact tokens in `index.css` / Shadcn theme variables so you never hardcode hex colors inside components:
- **Primary Action:** `#7C3AED` (Violet 600) with `#FFFFFF` text
- **Sidebar & Headings:** `#1E1B4B` (Deep Indigo-Violet) with `#EDE9FE` sidebar text
- **Page Background:** `#FAF5FF` (Soft Lavender Tint)
- **Card Surface:** `#FFFFFF` with `#E9D5FF` border
- **Muted / Secondary Text:** `#6B7280`
- **Status Colors:** Success `#16A34A` · Warning `#F59E0B` · Danger `#DC2626`

---

## Shared Reusable Building Blocks (Build Once, Reuse Everywhere)

| Item | Built in | Reused in |
| :--- | :--- | :--- |
| **Axios client** (`api/client.ts`) | Phase 1 | Every feature's API calls |
| **Shared TypeScript types** (`types/`) | Phase 1 | Forms, API responses, Redux, Tables |
| **`useDebounce` hook** | Phase 1 | Course search, user search, report filters |
| **`ProtectedRoute` & `AppLayout`** | Phase 2 | All Admin, Instructor, and Student pages |
| **`StatusBadge`** (draft, published, late, graded, passed, failed) | Phase 2/3 | Courses, Lessons, Assignments, Quizzes |
| **`ConfirmDialog`** (delete, submit quiz, enroll) | Phase 3 | Course delete, Module/Lesson delete, Quiz submit |
| **`DataTable`** (search, filter, pagination, loading skeleton, empty/error state) | Phase 3 | Admin courses, Users, Instructor courses, Submissions, Reports |
| **`CourseCard`** (catalogue mode & enrolled-with-progress mode) | Phase 3 | Browse Courses, Student Dashboard, Instructor Dashboard |
| **`FileInput` / Validator** (checks file type & size in browser) | Phase 3 | Course thumbnail, Lesson PDF, Assignment submission |
| **`StatCard`** (title, number, subtitle/trend, loading state) | Phase 6 | Admin Dashboard, Instructor Dashboard |

---

## `db.json` Collections Reference

Every phase reads and writes these same top-level arrays in `db.json`:
- `users` (id, name, email, password, role: `admin` | `instructor` | `student`, avatar, active, createdAt)
- `categories` (id, name, parentId)
- `courses` (id, title, description, thumbnail, categoryId, subcategoryId, price, isFree, level, status: `draft` | `published`, instructorId, createdAt)
- `modules` (id, courseId, title, position)
- `lessons` (id, moduleId, courseId, title, description, videoUrl, attachmentUrl, attachmentName, position, isPreview, published)
- `enrollments` (id, userId, courseId, enrolledAt, completedAt)
- `payments` (id, userId, courseId, enrollmentId, amount, createdAt)
- `lessonProgress` (id, userId, lessonId, courseId, lastSecond, completed, updatedAt)
- `bookmarks` (id, userId, lessonId, courseId, createdAt)
- `quizzes` (id, courseId, title, timeLimitMinutes, passPercent, maxAttempts, createdAt)
- `questions` (id, quizId, text, type: `single` | `multiple`, options: `{ id, text, isCorrect }[]`)
- `quizAttempts` (id, quizId, userId, attemptNo, startedAt, expiresAt, submittedAt, answers, scorePercent, passed)
- `assignments` (id, courseId, title, description, deadline, maxMarks, createdAt)
- `submissions` (id, assignmentId, userId, version, fileName, fileSize, fileUrl, isLate, marks, feedback, submittedAt)
- `certificates` (id, code, userId, courseId, templateName, issuedAt)
- `notifications` (id, userId, type, message, readAt, createdAt)
- `activities` (id, userId, action, targetTitle, createdAt)

---

## Phase 1: Foundation, `db.json`, & First Render Deploy

**Goal:** Set up all tools, folder structure, shared Axios client, `db.json` seed data, and deploy a working skeleton to Render.

### Step-by-Step Tasks
1. **Install packages:** Install `react-router-dom`, `axios`, `@reduxjs/toolkit`, `react-redux`, `react-hook-form`, `zod`, `@hookform/resolvers`, `recharts`, `lucide-react`, `json-server`, and set up Tailwind CSS + Shadcn UI.
2. **Folder structure:** Organize `src/` cleanly by purpose: `api/`, `app/` (Redux store), `components/ui/` (Shadcn), `components/shared/` (reusable components), `features/` (auth, courses, learning, quizzes, assignments, dashboards, certificates, reports), `hooks/`, and `types/`.
3. **Create `db.json`:** Add the empty/seeded collections above with 1 Admin, 1 Instructor, 1 Student, 2 Categories, and 2 sample Courses so you can test immediately.
4. **Shared Axios client & `useDebounce` hook:** Create one Axios instance pointing to the `json-server` URL (via `VITE_API_URL` env variable, defaulting to local `http://localhost:3001`), and a simple `useDebounce` hook.
5. **Render setup:** Configure `package.json` scripts so Vite builds `dist/` and `json-server` can serve `db.json` + static `dist/` on Render. Deploy once to verify the live URL loads data from `db.json`.

**Done when:** Running locally starts both React and `json-server`, the home page fetches and displays the seeded courses from `db.json`, and the live Render URL works.

---

## Phase 2: Authentication, Roles, Profile & App Layout

**Goal:** Complete user login, student registration, in-app password reset, user profile, session persistence, and role-based route protection.

### What We Reuse
- Shared Axios client, shared `User` type, React Hook Form + Zod, Redux store.

### Step-by-Step Tasks
1. **Auth Redux slice:** Store `currentUser` and `isAuthenticated` in Redux, synced with `localStorage` so refreshing the page keeps the user logged in.
2. **Auth API helpers:** Functions to check email/password against `users` in `db.json`, register a new Student (with unique email check), and update password/profile.
3. **Login & Register pages:** Build with React Hook Form + Zod. Keep form values on error and show clear validation messages.
4. **In-app Forgot/Reset Password:** Verify the user's email exists in `db.json`, then allow setting a new password.
5. **Protected Routes & Role Guards:** Create one reusable `ProtectedRoute` component that checks login status and allowed roles (`admin`, `instructor`, `student`), redirecting unauthorized users cleanly.
6. **Responsive `AppLayout`:** Sidebar on desktop, slide-out drawer on mobile, top bar with user name/role badge and Logout button.
7. **User Profile page:** View and edit own name, avatar URL, and password (reused by all 3 roles).

**Done when:** Admin, Instructor, and Student can log in, refresh without losing session, edit their profile, and cannot open pages belonging to another role.

---

## Phase 3: Course & Content Management (Admin & Instructor)

**Goal:** Manage categories, courses (CRUD, pricing, difficulty, draft/published, instructor assignment, search/filter/pagination), and course modules & lessons.

### What We Reuse
- `AppLayout`, `ProtectedRoute`, Axios client, `useDebounce`, React Hook Form + Zod.
- **New reusable components built here:** `DataTable`, `StatusBadge`, `ConfirmDialog`, `FileInput`, `CourseCard`.

### Step-by-Step Tasks
1. **Shared UI components:** Build `StatusBadge`, `ConfirmDialog`, `FileInput` (validates file type & size in browser), and `DataTable` (handles search input, filter dropdowns, pagination, loading skeleton, empty state, and error retry).
2. **Categories & Subcategories (Admin):** Simple CRUD page to create parent categories and subcategories.
3. **Course Management (Admin & Instructor):**
   - List courses using `DataTable` with debounced search, category/level/status filters, and `json-server` pagination (`_page`, `_limit`).
   - Create/Edit course form (title, description, thumbnail URL/validated image, category, subcategory, Free/Paid + price, difficulty level, Draft/Published status, assign Instructor).
   - Delete course using `ConfirmDialog`.
4. **Course Content Builder (Modules & Lessons):**
   - Add/edit/delete Modules inside a course.
   - Add/edit/delete Lessons inside a module (title, description, video URL, PDF/doc attachment with size/type validation, `isPreview` free toggle, `published` toggle).
   - Reorder lessons with **Up/Down buttons** (accessible and simple) and optional drag-and-drop, saving the new `position` to `db.json`.

**Done when:** An Admin can create/publish a course and assign an Instructor, and the Instructor can add modules, video/PDF lessons, preview toggles, and reorder lessons so the order survives a refresh.

---

## Phase 4: Student Learning Portal & Video Progress

**Goal:** Students browse published courses, enroll (with simulated checkout), watch videos with resume support, track completion, bookmark lessons, and download attachments.

### What We Reuse
- `CourseCard` (catalogue mode + enrolled progress mode), `StatusBadge`, `ConfirmDialog`, `useDebounce`, Axios client.

### Step-by-Step Tasks
1. **Course Catalogue & Filters:** Show **only `published` courses** (never `draft`). Reuse `useDebounce` for search, plus category, level, and Free/Paid filters.
2. **Course Details Page:** Show course info, syllabus (modules + lessons; only `isPreview` lessons playable before enrollment), and Enroll button.
3. **Enrollment & Simulated Checkout:**
   - Guard against duplicate enrollments (check `enrollments` for `(userId, courseId)` and disable button while submitting).
   - For paid courses, open a simulated checkout modal that writes a `payments` record and an `enrollments` record to `db.json`.
   - Write an `activities` record and enrollment `notifications` record.
4. **Student Learning Player:**
   - Collapsible module sidebar (keeps rendering fast even with many lessons).
   - HTML5 `<video>` player that loads `lastSecond` from `lessonProgress` after metadata loads, saves `lastSecond` every ~15 seconds and on pause, and marks lesson complete.
   - Calculate and display overall **Course Progress %** (completed published lessons / total published lessons).
   - Toggle **Bookmark** on any lesson (`bookmarks` collection).
   - Download permitted attachments.

**Done when:** A student can enroll once (even on double click), watch a video, refresh the page and resume at the exact second, see updated progress %, and bookmark lessons.

---

## Phase 5: Quizzes & Assignments

**Goal:** Instructors create timed quizzes and assignments; Students take quizzes (refresh-safe timer, auto-scoring) and submit assignments (with late flag & grading).

### What We Reuse
- `DataTable`, `StatusBadge`, `ConfirmDialog`, `FileInput`, `AppLayout`, `ProtectedRoute`.

### Step-by-Step Tasks
1. **Quiz Builder (Instructor):** Create a quiz for a course (title, time limit in minutes, pass %, max attempts) and add single-choice or multiple-choice questions.
2. **Quiz Player (Student):**
   - Start attempt: record `startedAt` and `expiresAt` in `db.json` (`quizAttempts`).
   - **Refresh-safe timer:** Compute remaining seconds from `expiresAt - now` on load and every second. Auto-submit when time hits 0.
   - **Duplicate-submit guard:** Check `submittedAt` before saving; disable submit button while pending; use `ConfirmDialog` for manual submit.
   - Auto-calculate score %, pass/fail, and display attempt history + answer feedback.
3. **Assignment Management (Instructor & Student):**
   - Instructor creates assignments with a deadline and max marks.
   - Student submits via `FileInput` (validates allowed types and max file size). Automatically flags `isLate` if `submittedAt > deadline`, and increments `version` for submission history.
   - Instructor views submissions in `DataTable`, enters marks + feedback/remarks, and updates status to `graded`.

**Done when:** Quiz timers survive a page refresh, duplicate submissions are blocked, and students can submit assignments and view instructor marks and feedback.

---

## Phase 6: Dashboards, Certificates, Notifications, Reports & Polish

**Goal:** Build Admin & Instructor analytics dashboards, Certificates with PDF download & public verification, Notifications, CSV Reports, and final deployment polish.

### What We Reuse
- `DataTable`, `StatusBadge`, `CourseCard`, `ProtectedRoute`, Axios client.
- **New reusable component:** `StatCard`.

### Step-by-Step Tasks
1. **Instructor Dashboard:** Reuse `StatCard` for assigned courses, total enrolled students, and average completion; list assigned courses and pending assignment submissions to grade.
2. **Admin Dashboard:** Reuse `StatCard` for total students, instructors, courses, active enrollments, total revenue, and completion rate; add Recharts bar/line charts for monthly enrollments and revenue, plus a Recent Activities feed.
3. **Certificates & Public Verification:**
   - Detect course completion (all published lessons completed + required quizzes passed) and generate a `certificates` record with a unique `code`.
   - Selectable certificate template preview + browser Print-to-PDF / PDF download.
   - Public `/verify/:code` route (no login required) to verify a certificate ID.
4. **Notifications:** Bell icon in top bar with unread count, dropdown/page showing course announcements, enrollment confirmations, quiz results, and assignment deadlines, with mark-as-read toggle.
5. **Reports & CSV Export (Admin):** Enrollment, course performance, instructor performance, quiz performance, and revenue tables using `DataTable` + a reusable CSV export helper that downloads any table as `.csv`.
6. **Final Polish & Deliverables:** Check mobile responsiveness on all screens, test role permissions across all routes, capture screenshots of major modules, write a clear `README.md` with local + Render setup instructions, and verify final Render deployment.

**Done when:** Every module works end-to-end on the live Render URL, all charts and reports match `db.json`, and a fresh clone runs from the `README.md`.

---

## How to Start a Phase in a New Chat

Copy and paste this prompt when starting a new chat:

> "We are building the LMS project from `lms_phase_plan.md`. We are using React + TypeScript (Vite), Tailwind + Shadcn UI, Redux Toolkit, Axios, React Hook Form + Zod, Recharts, and `json-server` (`db.json`) deployed on Render.
> Rules: No complex code, no unnecessary or duplicate code (reuse existing components/hooks/types), explain concepts simply, and guide me one small step at a time without dumping full files.
> Today we are starting **Phase [X], Step [Y]**. Please inspect our current workspace files first and guide me through the first small step."
