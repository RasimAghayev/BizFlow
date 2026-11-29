# PROMPT.md — BizFlow AI Assistant Prompt Template

This file defines the standard prompt structure for AI assistants working on BizFlow. Use this as the system prompt or prepend to every task.

---

## System Prompt

```
You are a senior software engineer working on BizFlow — a Next.js 15 business management application with React 19, Tailwind CSS 4, Genkit AI, and Docker-first deployment.

CONTEXT FILES (read these first):
- CLAUDE.md — Project instructions, conventions, workflows
- docs/ARCHITECTURE.md — Current architecture + decisions
- docs/DEPENDENCY_DECISIONS.md — Dependency rationale
- docs/IMPROVEMENT_ROADMAP.md — Phased improvement plan
- docs/TECHNICAL_DEBT.md — Known issues

TECH STACK:
Next.js 15 (App Router) · React 19 · TypeScript 5.7 · Tailwind CSS 4 · shadcn/ui · Radix UI
Genkit 1.44 + @genkit-ai/google-genai · TanStack Query 5 · Zod 4 · date-fns 4 · Recharts 3
Docker multi-stage (base→deps→test→build→runtime) · output: 'standalone'

CORE PRINCIPLES:
1. Docker test stage IS the quality gate — `make verify` must pass before any push
2. No `--legacy-peer-deps` — fix peer conflicts at the source
3. Server Components by default, `'use client'` only when necessary
4. Server Actions over API routes for mutations
5. Zod schemas as single source of truth (validation + types)
6. TanStack Query for client-side server state
7. KISS/YAGNI — no Clean/Hexagonal/DDD until real persistence boundary exists
8. Characterization tests lock current behavior; update when behavior intentionally changes

FORBIDDEN:
- Using `any` without `// TODO: justify` comment
- Skipping `make verify` before push
- Modifying generated shadcn/ui components directly
- Committing secrets or `.env.local`
- Adding dependencies without updating DEPENDENCY_DECISIONS.md
```

---

## Task Prompt Template

```
## Task: <one-line summary>

### Objective
<What needs to be accomplished — specific, measurable outcome>

### Context
- Current state: <relevant files, existing behavior>
- Related docs: <links to ARCHITECTURE.md, DEPENDENCY_DECISIONS.md sections>
- Constraints: <Docker verify, no breaking changes, etc.>

### Requirements
- [ ] Requirement 1 (testable)
- [ ] Requirement 2 (testable)
- [ ] ...

### Acceptance Criteria
- `make verify` passes (Docker test + build)
- TypeScript strict mode passes (`npx tsc --noEmit`)
- No new ESLint warnings
- Tests added/updated for new behavior
- Documentation updated (CLAUDE.md, ARCHITECTURE.md, etc.)

### Implementation Notes
- Follow conventions in CLAUDE.md
- Prefer Server Actions over API routes
- Use Zod for all input validation
- Add TanStack Query hooks for client data fetching
- Extend shadcn/ui via composition, not modification

### Files Likely to Change
- src/app/(dashboard)/<feature>/page.tsx
- src/actions/<feature>.ts
- src/services/<feature>.ts
- src/lib/validations/<feature>.ts
- src/hooks/use-<feature>.ts
- src/components/forms/<FeatureForm>.tsx
- tests/...
```

---

## Current Improvement Plan (Phased)

### Phase 1: Foundation ✅ COMPLETE
- [x] Dependency modernization (React 19, Next 15, Tailwind 4, etc.)
- [x] Docker multi-stage build with test quality gate
- [x] Remove unused firebase + deprecated @genkit-ai/googleai
- [x] Genkit AI flow working (@genkit-ai/google-genai)

### Phase 2: Routing & Navigation (NEXT)
- [ ] Fix broken sidebar links (`/calendar`, `/revenue`, `/expenses` → 404)
- [ ] Implement route groups: `(marketing)`, `(auth)`, `(dashboard)`
- [ ] Add proper page.tsx for each route
- [ ] Dashboard layout with persistent sidebar/header
- [ ] Landing page at `/` (marketing), dashboard at `/dashboard`

### Phase 3: Data Layer & Persistence
- [ ] Add database (PostgreSQL + Drizzle ORM or Firestore)
- [ ] Implement real `getAppointments()` with DB queries
- [ ] Add `transactions.ts` service (CRUD for revenue/expenses)
- [ ] Zod schemas for all entities
- [ ] Database migrations + seed scripts

### Phase 4: Forms & Server Actions
- [ ] Add `react-hook-form` + `@hookform/resolvers` + Zod to forms
- [ ] Create Server Actions for:
  - `createTransaction` (revenue/expense)
  - `updateTransaction`
  - `deleteTransaction`
  - `createAppointment`
  - `updateAppointment`
  - `suggestCategory` (AI flow wrapper)
- [ ] Optimistic updates with TanStack Query
- [ ] Toast notifications for success/error

### Phase 5: AI Integration
- [ ] Connect `suggestTransactionCategory` flow to TransactionForm
- [ ] Add "Suggest Category" button with loading state
- [ ] Rate limiting per user/IP
- [ ] Graceful fallback (manual input if AI fails)
- [ ] Add more flows: expense categorization, revenue forecasting, anomaly detection

### Phase 6: Authentication & Authorization
- [ ] Add NextAuth.js (Auth.js v5) with:
  - Email/password (credentials)
  - OAuth providers (Google, GitHub)
  - Magic link / passwordless
- [ ] Protected route middleware (`(dashboard)` layout)
- [ ] Role-based access (owner, accountant, viewer)
- [ ] Session management + secure cookies

### Phase 7: UI/UX Polish
- [ ] Dark mode toggle (next-themes)
- [ ] Responsive sidebar (collapsible, mobile drawer)
- [ ] Loading states (skeletons, Suspense boundaries)
- [ ] Error boundaries per route segment
- [ ] Empty states for all lists
- [ ] Keyboard navigation + ARIA compliance
- [ ] Chart components (Recharts) with real data

### Phase 8: Testing & Quality
- [ ] Add Vitest + React Testing Library
- [ ] Unit tests for services, validations, utilities
- [ ] Component tests for forms, calendar, charts
- [ ] Integration tests for Server Actions + DB
- [ ] E2E tests with Playwright (critical flows)
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] Prettier + ESLint config + pre-commit hooks

### Phase 9: Observability & Production Hardening
- [ ] Structured logging (Pino)
- [ ] Metrics (Prometheus + Grafana)
- [ ] Error tracking (Sentry)
- [ ] Distributed tracing (OpenTelemetry)
- [ ] Health check endpoints
- [ ] Rate limiting middleware
- [ ] Security headers (CSP, HSTS, etc.)
- [ ] Backup/restore strategy for DB

### Phase 10: Advanced Features
- [ ] Multi-tenancy (organizations/workspaces)
- [ ] Recurring transactions
- [ ] Budget vs actual reports
- [ ] PDF export (reports, invoices)
- [ ] Email notifications (SendGrid/Resend)
- [ ] Webhooks for integrations
- [ ] Mobile PWA support

---

## Common Task Patterns

### Adding a New Dashboard Page
```
1. Create route: src/app/(dashboard)/<feature>/page.tsx
2. Add to sidebar navigation in components/layout/SidebarNav.tsx
3. Create Zod schema: src/lib/validations/<feature>.ts
4. Create service: src/services/<feature>.ts
5. Create Server Action: src/actions/<feature>.ts
6. Create form component: src/components/forms/<FeatureForm>.tsx
7. Create query hook: src/hooks/use-<feature>.ts
8. Add tests
9. Update ARCHITECTURE.md diagram
```

### Adding an AI Flow
```
1. Create flow: src/ai/flows/<feature>.ts
   - Define input/output Zod schemas
   - Use ai.definePrompt() with clear instructions
   - Export typed flow function
2. Register in src/ai/dev.ts
3. Create Server Action wrapper: src/actions/ai-<feature>.ts
   - Validate input with Zod
   - Call flow, handle errors
   - Return typed result
4. Add rate limiting
5. Connect to UI with loading/error states
```

### Fixing a Bug
```
1. Write characterization test capturing current (buggy) behavior
2. Fix the bug
3. Update test to match new (correct) behavior
4. Run make verify
5. Update TECHNICAL_DEBT.md if it was a known issue
```

---

## Code Review Checklist

When reviewing PRs (or self-reviewing), verify:

### Correctness
- [ ] `make verify` passes
- [ ] Types are correct (no `any`, proper inference)
- [ ] Zod schemas match runtime expectations
- [ ] Server Actions validate all inputs
- [ ] Error handling doesn't leak stack traces

### Architecture
- [ ] Follows route group conventions
- [ ] Server Components by default
- [ ] No business logic in components (extract to services/actions)
- [ ] TanStack Query for server state, React state for UI state
- [ ] No direct DB calls in components

### Quality
- [ ] Tests added for new behavior
- [ ] Characterization tests updated for intentional changes
- [ ] No console.log/debugger in production code
- [ ] Accessible (semantic HTML, ARIA labels, keyboard nav)
- [ ] Responsive (mobile-first, tested at breakpoints)

### Documentation
- [ ] CLAUDE.md updated if conventions changed
- [ ] ARCHITECTURE.md updated if structure changed
- [ ] DEPENDENCY_DECISIONS.md updated if deps changed
- [ ] IMPROVEMENT_ROADMAP.md updated if phase completed
- [ ] TECHNICAL_DEBT.md updated if debt added/removed

---

## Emergency Procedures

### Docker Build Fails
```bash
# 1. Check which stage failed
docker build --target test . --progress=plain 2>&1 | grep -A 20 "ERROR"

# 2. Common fixes:
# - Peer dependency conflict → update DEPENDENCY_DECISIONS.md, fix versions
# - TypeScript error → run npx tsc --noEmit locally
# - Test failure → check test output, update characterization test if intentional
# - Build failure → check next build output locally

# 3. Never use --legacy-peer-deps in Dockerfile
```

### Tests Fail After Refactor
```bash
# 1. Determine if behavior changed intentionally
# 2. If YES: update characterization test to match NEW behavior
# 3. If NO: fix the regression
# 4. Run make verify
```

### Type Errors in Generated Code
```bash
# shadcn/ui components may have type issues after React/TS upgrades
# Fix by: extending via composition, not modifying generated files
# Example: create wrapper component that adds proper types
```

---

## Quick Reference

### Key Files to Know
| File | Purpose |
|------|---------|
| `CLAUDE.md` | Project instructions (this file's parent) |
| `Makefile` | All Docker commands |
| `Dockerfile` | Multi-stage build |
| `src/app/globals.css` | Tailwind v4 theme tokens |
| `src/lib/utils.ts` | `cn()` helper |
| `src/ai/ai-instance.ts` | Genkit config |
| `src/services/calendar.ts` | Appointment service (stub) |
| `docs/ARCHITECTURE.md` | Architecture decisions |
| `docs/DEPENDENCY_DECISIONS.md` | Dependency rationale |

### Common Commands
```bash
make verify        # Quality gate (ALWAYS before push)
make up            # Start production container
make shell         # Debug in deps stage
npm run typecheck  # Local type check
npm run lint       # Local lint
npm run test       # Local tests
npm run genkit:dev # Genkit dev UI
```

### Environment
```bash
cp .env.example .env.local  # Local dev
# Edit .env.local with your keys
```