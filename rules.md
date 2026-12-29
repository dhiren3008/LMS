# Skillify LMS — AI & Engineering Rulebook (`rules.md`)

> **Always read alongside:** `lms_phase_plan.md` (roadmap & `db.json` schema) and `previous_phase.md` (what is already built, exports, and scope decisions).

---

## Ground Rules (Copy This Into Every New Chat)

1. **Beginner-friendly & step-by-step:** Build one small feature block at a time. Explain the concept and *why* we use it before writing it give the hints so i can write on my own. Simple, readable code over clever abstractions.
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

## 1. AI Workflow & Communication Rules

1. **Read context first:** Before writing or proposing code, read `previous_phase.md` and the relevant section of `lms_phase_plan.md`. Check existing files and exports instead of guessing or recreating them.
2. **One small step at a time:** Build one small, focused feature block at a time. Briefly explain the concept and *why* we are using an approach before writing code.
3. **Simple over clever:** Prefer clear, beginner-friendly, readable TypeScript and React over over-engineered abstractions.
4. **Targeted edits only:** Do not rewrite unrelated files or dump full-file rewrites when a small, focused change works.
5. **Respect scope decisions:** Follow any scope adjustments documented in `previous_phase.md` (e.g., removed navigation links or deferred screens). Never silently re-introduce skipped features unless the user explicitly asks.
6. **Update phase memory:** At the end of each phase (or after major structural changes), append a concise summary of new files, exports, behaviors, and verification results to `previous_phase.md`.

---

## 2. Architecture, Imports & File Separation

Keep `src/` strictly organized by responsibility and use the `@/` path alias for cross-folder imports:

- **`src/App.tsx`:** Strictly for `<Routes>` and startup `verifySession` dispatch. Never put page UI, forms, or API calls inside `App.tsx`.
- **`src/features/<feature>/`:** Feature pages, feature-only subcomponents, Zod schemas (`*Schemas.ts`), typed API helpers (`*Api.ts`), and Redux slices (`*Slice.ts`).
  - Feature folders: `auth`, `courses`, `learning`, `quizzes`, `assignments`, `dashboards`, `certificates`, `reports`.
- **`src/components/shared/`:** Cross-feature reusable UI components.
- **`src/components/ui/`:** Shadcn UI primitives (`button.tsx`, `card.tsx`, `input.tsx`, `label.tsx`, etc.). Do not modify primitives unnecessarily or mix business logic into them.
- **`src/hooks/`:** Reusable custom hooks.
- **`src/lib/`:** Shared utilities (`utils.ts`) and shared Zod field builders (`validations.ts`).
- **`src/types/index.ts`:** Single source of truth for all `db.json` collection types and shared domain unions.
- **`src/api/client.ts`:** Single shared Axios instance (`apiClient`).
- **`src/app/`:** Redux store (`store.ts`) and typed hooks (`hooks.ts` — `useAppDispatch`, `useAppSelector`).

### Component Size Rule
- Keep components focused and under **~150 lines**.
- If a component grows beyond ~150 lines or repeats JSX/logic, split it into smaller co-located components (e.g., `CourseFormPage.tsx` → `CourseDetailsCard.tsx` + `CourseSidebarPanel.tsx`, table column defs in `*Columns.tsx`) or promote truly reusable UI to `src/components/shared/`.

---

## 3. Reuse-First Inventory (Check Before Creating)

Always check whether an existing module solves your need before creating a new file:

- **API & Auth helpers:**
  - `apiClient` (`src/api/client.ts`)
  - `toSafeUser`, `assertActiveUser`, and auth API functions (`src/features/auth/authApi.ts`)
  - `getRoleHomePath` (`src/features/auth/authUtils.ts`)
- **Hooks:**
  - `useDebounce` (`src/hooks/useDebounce.ts`)
  - `useAsyncData` (`src/hooks/useAsyncData.ts`) — returns `{ data, loading, error, reload }` with unmount safety
  - `useAppDispatch`, `useAppSelector` (`src/app/hooks.ts`)
- **Validation builders (`src/lib/validations.ts`):**
  - `requiredText`, `emailField`, `passwordField`, `optionalHttpUrl`, `optionalImageSource`, `nonNegativeNumber`, `PASSWORD_MISMATCH_MESSAGE`
- **Shared UI (`src/components/shared/`):**
  - Layout & routing: `AppLayout`, `SidebarContent`, `ProtectedRoute`, `UserAvatar`
  - Feedback & states: `StatusBadge`, `FormAlert`, `ErrorStateCard`, `ConfirmDialog`
  - Inputs & forms: `FormField`, `PasswordInput`, `FileInput`
  - Data & cards: `DataTable`, `FilterBar`, `Pagination`, `CourseCard`

---

## 4. Data Layer, State & Validation Rules

1. **No raw API calls in components:** Wrap every `apiClient` call in a typed helper function inside `src/features/<feature>/*Api.ts`. Never call `fetch`/`axios` directly or hardcode endpoint URLs inside JSX components.
2. **One source of truth for `db.json` types:** All 17 `db.json` collections (`users`, `categories`, `courses`, `modules`, `lessons`, `enrollments`, `payments`, `lessonProgress`, `bookmarks`, `quizzes`, `questions`, `quizAttempts`, `assignments`, `submissions`, `certificates`, `notifications`, `activities`) are typed in `src/types/index.ts`.
3. **Never expose passwords in client state:** Always strip `password` via `toSafeUser` (`SafeUser = Omit<User, 'password'>`) before storing user data in Redux or `localStorage`.
4. **One source of truth for form types & validation:**
   - Define Zod schemas in `*Schemas.ts` reusing `src/lib/validations.ts`.
   - Derive form TypeScript types with `z.infer<typeof schema>`.
   - Use React Hook Form with `zodResolver`, `mode: 'onTouched'`, and `FormField` (which renders required `*`, `aria-invalid`, and `role="alert"` errors).
5. **Preserve form input on failure:** Never reset a form if an API call fails—display an error banner (`FormAlert`) so the user keeps all typed input.
6. **Keep state where it belongs:**
   - Use **Redux Toolkit** only for global app state (`auth`, and `notifications` when built).
   - Keep page lists, filters, search inputs, modals, and form values in local state or `useAsyncData`.
7. **Persist real domain actions to `db.json`:** Enrollments, payments, lesson progress, bookmarks, quiz attempts, submissions, certificates, notifications, and activities must be persisted in `db.json`—never stored only in Redux or memory.
8. **Never store derived data:** Compute progress %, completion rates, enrollment counts, and module/lesson counts from `lessonProgress`, `enrollments`, `modules`, and `lessons` rather than saving duplicate totals in `db.json` or Redux.

---

## 5. UI, Styling & Safety Guardrails

1. **Electric Violet theme tokens only:** Use the CSS variables and Tailwind v4 `@theme inline` semantic classes defined in `src/index.css` (`bg-primary`, `text-primary-foreground`, `bg-card`, `border-border`, `text-muted-foreground`, `--success`, `--warning`, `--destructive`, etc.). **Never hardcode hex colors** inside components.
2. **Handle all 3 async states:** Every async view must clearly handle:
   - **Loading** (skeleton or spinner)
   - **Error** (`ErrorStateCard` / `FormAlert` with retry or preserved form input)
   - **Empty / Success**
3. **Double-click & idempotency guards:**
   - Disable mutating buttons (`Enroll`, `Submit`, `Delete`, `Save`, etc.) while `isSubmitting` / `isLoading` is true.
   - Guard against duplicate records in logic (e.g., verify no existing enrollment for `(userId, courseId)` before enrolling; verify `submittedAt` is unset before saving a quiz submission).
4. **Enforce role & ownership everywhere:**
   - Guard routes with `ProtectedRoute` (`admin`, `instructor`, `student`).
   - Enforce visibility and ownership in UI and API queries (e.g., students only see `published` courses, never `draft`; instructors only manage courses assigned to them; users only edit their own profile).
5. **Client-side file validation:** Always use `FileInput` (or its validation pattern) to validate allowed file extensions and max file size before reading or submitting files.

---

## 6. Stack & Deployment Guardrails

Respect the exact package versions configured in `package.json`:
- **React 19 + TypeScript + Vite:** Keep `tsconfig` clean (`tsc -b`).
- **Tailwind CSS v4 (`@tailwindcss/vite`) + Shadcn on `@base-ui/react`:** Check existing files in `src/components/ui/` before passing Radix-only props like `asChild`.
- **Zod v4 (`zod@^4.6.7`):** Follow Zod v4 API conventions used in `src/lib/validations.ts` (e.g., `{ message: ... }` on `z.number()`).
- **`json-server` v1 beta (`^1.0.0-beta.15`):** Verify query/pagination parameter behavior against the installed `json-server` v1 beta rather than assuming legacy v0.17 flags.
- **Deploy-ready configuration:** Keep API base URL in `VITE_API_URL` (via `src/api/client.ts`), keep `db.json` seeded with realistic valid records, and do not break `npm run build` or `npm start` (`json-server db.json --host 0.0.0.0 --port ${PORT:-3001} --static ./dist`) used for Render.

---

## 7. Verification & Definition of Done

A step or feature is **not done** until:
1. `npm run build` (`tsc -b && vite build`) passes with **0 errors**.
2. `npm run lint` (`eslint .`) passes with **0 errors and 0 warnings** (do not disable ESLint rules to hide issues).
3. All modified flows respect role permissions, 3 async states, form error preservation, and `db.json` persistence.
