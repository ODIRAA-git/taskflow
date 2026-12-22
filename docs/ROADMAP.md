# TaskFlow Roadmap

_Last reviewed: 2026-12-22. Based on the code in the working tree, including uncommitted changes (JWT auth on the backend, login/register pages, `ProtectedRoute`)._

---

## 1. What exists today

### Frontend (`frontend/`: React 19, TypeScript, Vite, Tailwind, React Router 7)

| Route | Page | State |
|---|---|---|
| `/` | `HomePage` | Static landing page (navbar, features, how-it-works, footer). The "Get Started" button does nothing. |
| `/register` | `RegisterPage` | Calls `POST /api/auth/register`, then redirects to `/login` with a success message. |
| `/login` | `LoginPage` | Calls `POST /api/auth/login` and stores `token` and `user` in `sessionStorage`. |
| `/dashboard` | `DashboardPage` | Protected. Stat cards (projects, tasks, completed) and "Recent Activity" built from the real task list. Quick Actions buttons are placeholders. |
| `/projects` | `ProjectsPage` | Protected. Create, edit and delete projects. |
| `/tasks` | `TasksPage` | Protected. Three-column board (To Do / In Progress / Done) with create, edit and delete, plus a "Move →" button that cycles the status. |

- `ProtectedRoute` redirects to `/login` when there is no token in `sessionStorage`.
- API calls use `fetch` with hardcoded `http://localhost:5001` URLs (`services/authService.ts`, `projectService.ts`, `taskService.ts`).
- `@tanstack/react-query` and `axios` are installed but not used.

### Backend (`backend/`: Express 5, Prisma 7 with the `pg` adapter, PostgreSQL)

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/` | – | Health text |
| POST | `/api/auth/register` | – | Requires a name, an email and a password of at least 8 characters. The email is lowercased. bcrypt with cost 12. Returns 409 on a duplicate email. |
| POST | `/api/auth/login` | – | Returns a JWT (`userId`, valid 1 day) and the user. |
| GET | `/api/projects` | JWT | The caller's projects, including the owner and the tasks. |
| POST | `/api/projects` | JWT | `name` is required. `ownerId` comes from the token. |
| PUT | `/api/projects/:id` | JWT | Validates the ID. Returns 404 if the project is missing or not owned by the caller. |
| DELETE | `/api/projects/:id` | JWT | Same checks as PUT. Returns 204. |
| GET | `/api/tasks` | JWT | The caller's tasks, including the project and the user. |
| POST | `/api/tasks` | JWT | `title` is required. Checks that the optional `projectId` is owned by the caller. |
| PUT | `/api/tasks/:id` | JWT | Full replace (title, priority, status, projectId). |
| DELETE | `/api/tasks/:id` | JWT | Returns 204 or 404. |

- Layering: routes → controllers (validation, HTTP codes) → services (Prisma). "Not found" errors are signalled through `error.name`.
- `authenticateToken` middleware reads `Authorization: Bearer <token>` and requires the `JWT_SECRET` env variable.

### Database (`backend/prisma/`)

- Models: `User` (unique email), `Project` (required `ownerId`), `Task` (`priority` and `status` are free-text strings with defaults `"Medium"` and `"To Do"`; optional `projectId` and `userId`).
- One migration (`20260724133557_init`). Deleting a project sets its tasks' `projectId` to NULL.
- `prisma/seed.ts` creates `demo@taskflow.com`.

### Tests

- **None.** No test framework or test files, and no `test` script in either package.

### CI

- **None.** There is no `.github/` directory and no other pipeline config.

### Tooling status (checked on 2026-12-22)

- `backend`: `tsc --noEmit` passes.
- `frontend`: `tsc -p tsconfig.app.json` **fails with 20 errors**, so `npm run build` fails. `eslint .` reports 1 error.

---

## 2. What is missing or broken

### Bugs and errors

1. **The frontend never sends the JWT.** `projectService.ts` and `taskService.ts` call the API without an `Authorization` header, but every `/api/projects` and `/api/tasks` route now requires one. After logging in, every project and task request returns 401, so the dashboard, projects and tasks pages all show no data.
2. **The password hash leaks.** `taskService.getAllTasks` uses `include: { user: true }`, so `GET /api/tasks` returns each task's user **including the bcrypt `password` field**.
3. **The frontend build fails.** In `TasksPage.tsx`, `useState([{ title, tasks: [] }])` infers `tasks: never[]`, which causes 19 type errors. `DashboardLayout.tsx` needs `import type { ReactNode }` because of `verbatimModuleSyntax`.
4. **Lint error:** `useState<any[]>` in `ProjectsPage.tsx`.
5. **Editing a task drops its project.** The frontend `updateTask` never sends `projectId`, and the backend sets `projectId: projectId ?? null`. Any edit or "Move →" removes the task from its project.
6. **The seeded demo user cannot log in.** Its password is stored in plain text (`"temporary-password"`), so `bcrypt.compare` always fails. There is also no `seed` script or Prisma seed config to run it.
7. **Expired tokens still pass `ProtectedRoute`.** It only checks that a token exists. Nothing clears the session or redirects on a 401, and there is no logout.
8. **Broken link:** the sidebar links to `/profile`, which has no route.
9. **Stale README.** The README references `docs/screenshots/taskflowTaskPage.png`, which is deleted in the working tree; the new file is `TaskpageActiviities.png`, which looks misspelled. The README omits `JWT_SECRET`. Its roadmap lists "Dashboard connected to real data" and "Authentication" as not done.

### Missing validation

- `priority` and `status` accept any string, in both the API and the schema. The board only shows the three known statuses, so a task with any other status disappears from the board.
- `description` on projects is not type-checked. A non-string value reaches Prisma and returns a 500.
- `PUT /api/tasks/:id` resets missing `priority` or `status` to their defaults rather than rejecting or keeping them.
- Registration only checks that the email is non-empty; there is no format check. There is no maximum length on names, titles or descriptions.
- Malformed JSON bodies get Express's default HTML error rather than a JSON `{ message }`.
- The frontend shows errors only through `console.error`. There are no loading states and no confirmation before deleting.

### Missing tests and infrastructure

- No backend tests (auth, ownership checks, validation) and no frontend tests.
- No CI.
- The backend has no `build` or `start` script, and `tsconfig.json` has no `outDir` or `rootDir`. It also sets `"jsx": "react-jsx"`, which an Express app doesn't need.
- `server.ts` creates the app and calls `listen` in the same file, so it can't be imported by tests.
- Hardcoded API URLs. `cors()` allows every origin. There is no `.env.example`.
- Duplicate `Task` types (`types/task.ts` and `services/taskService.ts`). The frontend `Project` type doesn't match the API, where `description` can be `null`.
- Unused dependencies: `axios` and `@tanstack/react-query` in the frontend. The root `package.json` has stray Prisma and Tailwind dependencies.
- The `index.html` title is still `frontend`. `backend/.gitignore` ignores `/src/generated/prisma`, which the generator does not output to.

---

## 3. Task list (one commit each)

Ordered so that the app works again first, then is secured, testable, verified in CI, and finally extended.

### Phase A: Make the app work again with auth

1. Commit the in-progress backend auth work (middleware, auth routes, scoped services).
   `feat(auth): add JWT register/login and protect project and task routes`
2. Commit the login and register pages, `authService` and `ProtectedRoute`.
   `feat(client): connect login and register pages and add protected routes`
3. Add a shared `apiFetch` helper that adds the `Authorization` header from `sessionStorage`.
   `feat(client): add authenticated fetch helper`
4. Use `apiFetch` in `projectService.ts`.
   `fix(client): send auth token with project requests`
5. Use `apiFetch` in `taskService.ts`.
   `fix(client): send auth token with task requests`
6. On a 401, clear the session and redirect to `/login`.
   `feat(client): log out and redirect on unauthorized responses`
7. Add a logout button to the dashboard sidebar.
   `feat(client): add logout button`
8. Remove the `/profile` sidebar link, or point it at a placeholder page (see question 3).
   `fix(client): remove dead profile link`

### Phase B: Security and data fixes

9. Change the user `include` in `getAllTasks` to select only `id`, `name` and `email`.
   `fix(api): stop returning password hash in task responses`
10. Hash the demo user's password in the seed.
    `fix(db): hash demo user password in seed`
11. Add the `prisma.seed` config and a `db:seed` npm script.
    `chore(db): add seed script`
12. Add `backend/.env.example` with `DATABASE_URL`, `JWT_SECRET` and `PORT`.
    `docs(server): add env example`

### Phase C: Green build and lint

13. Type the board columns state in `TasksPage.tsx`.
    `fix(client): type task board state so build passes`
14. Use `import type { ReactNode }` in `DashboardLayout.tsx`.
    `fix(client): use type-only ReactNode import`
15. Replace `any[]` with `Project[]` and make `description` nullable.
    `fix(client): type projects state`
16. Merge the two `Task` types into `types/task.ts`.
    `refactor(client): consolidate task type`

### Phase D: Validation

17. Validate `status` and `priority` against the allowed values (400 otherwise).
    `fix(api): validate task status and priority`
18. Validate that a project's `description` is a string or null.
    `fix(api): validate project description type`
19. Keep the existing `projectId` when it is omitted from a task update, and accept explicit `null` to unlink.
    `fix(api): preserve task project on update`
20. Send `projectId` from the frontend when editing or moving a task.
    `fix(client): keep task project when editing or moving`
21. Add a JSON error handler for malformed bodies and unexpected errors.
    `feat(api): add JSON error handler`
22. Check the email format and add maximum lengths on register.
    `fix(auth): validate email format and field lengths`
23. Migrate `status` and `priority` to Prisma enums (after 17; see question 5).
    `refactor(db): use enums for task status and priority`

### Phase E: Tests

24. Split `server.ts` into `app.ts` (exports the app) and `server.ts` (calls `listen`).
    `refactor(server): separate app from server startup`
25. Add Vitest, Supertest and a `test` script, with a test database setup.
    `test(server): set up vitest and supertest`
26. Add tests for register and login (success, 400, 401, 409).
    `test(auth): cover register and login`
27. Add tests for the auth middleware (missing, invalid and expired tokens).
    `test(auth): cover token middleware`
28. Add tests for the project routes, including ownership checks (404 for another user's project).
    `test(api): cover project routes`
29. Add tests for the task routes, including validation and ownership.
    `test(api): cover task routes`
30. Add Vitest and React Testing Library to the frontend, with a first test for `ProtectedRoute`.
    `test(client): set up vitest and test protected route`

### Phase F: CI and build scripts

31. Add backend `build` and `start` scripts, plus `outDir` and `rootDir`, and remove the unneeded `jsx` option.
    `chore(server): add build and start scripts`
32. Add a GitHub Actions job that runs lint, type-check and build for the frontend.
    `ci: lint and build frontend`
33. Add a GitHub Actions job that type-checks and tests the backend against a Postgres service.
    `ci: type-check and test backend`

### Phase G: Config and docs

34. Read the API base URL from `VITE_API_URL`.
    `feat(client): configure API URL via env`
35. Restrict CORS to the origins listed in `CORS_ORIGIN`.
    `feat(server): restrict CORS origin via env`
36. Update the README: `JWT_SECRET`, the auth endpoints, the screenshot path and the roadmap checkboxes.
    `docs: update README for auth and current status`
37. Remove unused dependencies (`axios`, `react-query`, the root `package.json` dependencies) (see question 4).
    `chore: remove unused dependencies`
38. Set the `index.html` title to "TaskFlow".
    `chore(client): set page title`

### Phase H: UX and features

39. Add loading and error messages to the projects page.
    `feat(client): show loading and error states on projects page`
40. Add the same to the tasks page.
    `feat(client): show loading and error states on tasks page`
41. Ask for confirmation before deleting a project or task.
    `feat(client): confirm before deleting`
42. Wire the Quick Actions and the "Get Started" button to routes.
    `feat(client): wire quick actions and get started button`
43. Add a project selector to the task form.
    `feat(client): assign tasks to projects`
44. Add a project filter on the tasks page.
    `feat(client): filter tasks by project`
45. Add drag-and-drop between board columns.
    `feat(client): drag and drop tasks between columns`

### Later (from the previous roadmap, not broken into commits yet)

- Profile page, profile update and password change
- Team invitations, project members, roles and permissions, assigning tasks to members
- API documentation (OpenAPI)
- Deployment: production database, backend and frontend hosting, production env variables, smoke tests
- Notifications, activity history, search, real-time updates, file uploads, AI task features, analytics

---

## 4. Questions

1. **Uncommitted work:** should the backend auth changes and the frontend token fix (tasks 1–5) go in as separate commits as listed, or do you want them squashed so that `main` never has a commit where the frontend can't load data?
2. **Token storage:** `sessionStorage` is labelled "temporary" in `LoginPage`. Do you want to move to httpOnly cookies, or keep Bearer tokens for now?
3. **`/profile`:** remove the link for now, or build a basic profile page soon?
4. **Root `package.json`:** is it intentional (a planned workspace or monorepo setup) or leftover? And did you plan to adopt `axios` or React Query, or can they go?
5. **Status and priority:** are "To Do / In Progress / Done" and "Low / Medium / High" final? An enum migration (task 23) is harder to change later.
6. **Deleting a project:** should its tasks be deleted too, or kept unassigned (current behaviour)?
7. **`Task.userId`:** is this the task's creator or its assignee? This matters for the team features.
8. **Screenshots:** should `TaskpageActiviities.png` be renamed and the deletion of `taskflowTaskPage.png` committed? Also, `frontend/README.md` came back as an untracked file right after the commit that removed it; should it be deleted again?
9. **Test runner:** is Vitest fine for both packages, or do you prefer Jest?
10. **Prisma 7:** the schema uses the `prisma-client-js` generator with no `output`. Do you plan to switch to the newer `prisma-client` generator? `backend/.gitignore` suggests you once had it.
