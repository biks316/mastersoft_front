# Architect frontend: status

Verified with `npm test`, `npm run typecheck`, `next build` and `eslint` (all exit 0).

- `packages/shared`: Zod contracts for project steps, environments, environment status and `ProjectSummary`. 3 tests.
- `apps/web`: Next.js App Router, TypeScript strict, Tailwind, ESLint. Vitest + React Testing Library (jsdom). 7 tests.
- Projects dashboard (`apps/web/features/dashboard`): lists projects with step and dev/test/prod badges, plus an empty state. It renders empty because no backend endpoint exists yet.

Not done yet:
- Backend contract for projects (needs a contract proposal to the backend agent; no endpoint is mocked).
- Auth, Discover, Design, Generate, Deploy, Observe and Settings screens.
- Loading and error states, Playwright tests, theme toggle, OpenTelemetry.
- Dependency install needs roughly 1 GB free; the npm cache (`~/.npm`) grows during installs.
