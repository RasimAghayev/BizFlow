# CLAUDE.md — BizFlow Project Instructions

This file contains project-specific instructions for AI assistants working on BizFlow. It is the single source of truth for conventions, workflows, and architectural decisions.

## Project Overview

**BizFlow** — A modern business management application built with Next.js 15, React 19, Tailwind CSS 4, and Genkit AI. Designed for small businesses to manage revenue, expenses, appointments, and AI-assisted categorization.

**Stack**: Next.js 15 (App Router) · React 19 · TypeScript 5.7 · Tailwind CSS 4 · shadcn/ui · Radix UI · Genkit 1.44 · Google GenAI · TanStack Query · Zod 4 · date-fns 4 · Recharts 3 · Docker multi-stage

---

## Development Workflow

### Prerequisites
- Docker Desktop (for containerized dev/prod)
- Node.js 22+ (for local tooling if needed)
- `GOOGLE_GENAI_API_KEY` environment variable for AI features

### Commands (via Makefile)
```bash
make verify   # Docker test + build (quality gate - ALWAYS run before push)
make up       # Start production container (after verify passes)
make down     # Stop container
make test     # Run tests in Docker (test stage)
make build    # Build production image
make lint     # Type-check + lint in Docker
make shell    # Interactive shell in deps stage
make clean    # Remove local Docker images
```

### Local Development (without Docker)
```bash
npm install          # Install dependencies
npm run dev          # Start dev server on :3000
npm run genkit:dev   # Start Genkit dev UI
npm run typecheck    # TypeScript check
npm run lint         # ESLint
npm run test         # Run tests (tsx --test)
npm run build        # Production build
```

### Git Workflow
- **main**: Production-ready, protected branch
- **test**: Staging branch for Docker-verified changes
- **feature/***: Feature branches off `test`
- **PR flow**: feature → test (verify passes) → main (review + merge)

---

## Code Conventions

### TypeScript
- **Strict mode**: Enabled (`strict: true` in tsconfig.json)
- **Path aliases**: `@/*` → `./src/*`
- **No `any`**: Use `unknown` or proper types; `any` requires justification comment
- **Interfaces over types**: For object shapes that may be extended
- **Zod schemas**: Single source of truth for validation + types (`z.infer<typeof schema>`)

### React / Next.js
- **Server Components by default**: Only add `'use client'` when needed (interactivity, hooks, browser APIs)
- **App Router patterns**: Use `layout.tsx`, `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`
- **Route groups**: `(auth)`, `(dashboard)`, `(marketing)` for layout organization
- **Server Actions**: For mutations (form submissions, AI calls) — prefer over API routes
- **TanStack Query**: For client-side data fetching/caching (server state)
- **React Hook Form + Zod**: For form validation

### Styling (Tailwind CSS 4)
- **CSS-first config**: `@theme` in `globals.css` — no `tailwind.config.ts`
- **shadcn/ui primitives**: Use Radix-based components from `src/components/ui/`
- **Color tokens**: Semantic CSS variables (`--color-primary`, `--color-muted`, etc.)
- **Dark mode**: Class-based (`.dark` on `<html>`) — handled by `next-themes` (to add)
- **Responsive**: Mobile-first, `md:`/`lg:` breakpoints

### AI / Genkit
- **Plugin**: `@genkit-ai/google-genai` (NOT deprecated `@genkit-ai/googleai`)
- **Model**: `googleai/gemini-2.0-flash` (configurable via env)
- **Flows**: Define in `src/ai/flows/*.ts` — export typed input/output schemas
- **Prompts**: Use `ai.definePrompt()` with Handlebars templates
- **Server-only**: Flows run on server (Node.js) — never expose API keys to client

### Docker
- **Multi-stage**: `base → deps → test → build → runtime`
- **Test stage IS the quality gate**: `docker build --target test` must pass
- **Runtime**: `output: 'standalone'` + non-root user + healthcheck + graceful shutdown
- **No `--legacy-peer-deps`**: Strict `npm install` (peer conflicts = fix dependencies)

---

## Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── (auth)/            # Auth routes (login, register) — to add
│   ├── (dashboard)/       # Protected dashboard routes
│   │   ├── calendar/      # Calendar page
│   │   ├── revenue/       # Revenue page
│   │   ├── expenses/      # Expenses page
│   │   └── layout.tsx     # Dashboard shell (sidebar, header)
│   ├── api/               # API routes (minimal - prefer Server Actions)
│   ├── globals.css        # Tailwind v4 @theme + design tokens
│   ├── layout.tsx         # Root layout (fonts, providers)
│   ├── page.tsx           # Landing/marketing page
│   └── providers.tsx      # Client providers (QueryClient, Theme, Toaster)
├── components/
│   ├── ui/                # shadcn/ui primitives (generated - don't modify directly)
│   ├── forms/             # Business form components (TransactionForm, etc.)
│   ├── charts/            # Chart components (Recharts wrappers)
│   ├── calendar/          # Calendar-specific components
│   └── layout/            # Layout components (Sidebar, Header, Footer)
├── lib/
│   ├── utils.ts           # cn() helper
│   ├── validations/       # Zod schemas (shared client/server)
│   ├── constants.ts       # App constants
│   └── db/                # Database client (to add - Firestore/Drizzle)
├── hooks/
│   ├── use-toast.ts       # Toast hook
│   ├── use-mobile.tsx     # Mobile detection
│   └── use-*.ts           # Custom hooks
├── services/
│   ├── calendar.ts        # Appointment service (needs real impl)
│   ├── transactions.ts    # Revenue/expense service (to add)
│   └── ai.ts              # AI service wrapper (to add)
├── ai/
│   ├── ai-instance.ts     # Genkit initialization
│   ├── dev.ts             # Genkit dev server entry
│   └── flows/
│       └── suggest-transaction-category.ts  # AI categorization flow
├── types/
│   └── index.ts           # Shared TypeScript types
└── styles/
    └── globals.css        # (already at app/globals.css)
```

---

## Key Architectural Decisions

| Decision | Rationale | Reference |
|----------|-----------|-----------|
| **No Clean/Hexagonal/DDD yet** | Zero persisted domain data, one external integration (Genkit). KISS/YAGNI. | `docs/ARCHITECTURE.md` |
| **Server Actions over API routes** | Colocated with UI, type-safe, streaming support, less boilerplate | Next.js 15 best practice |
| **TanStack Query for client state** | Server state caching, deduping, optimistic updates | Industry standard |
| **Zod as single source of truth** | Runtime validation + static types, no drift | `docs/DEPENDENCY_DECISIONS.md` |
| **Docker test stage = quality gate** | Same environment as CI/prod, no "works on machine" | `Makefile`, `Dockerfile` |
| **Removed firebase SDK** | Zero call sites, peer conflict with Genkit | `docs/DEPENDENCY_DECISIONS.md` |
| **@genkit-ai/google-genai** | Deprecated `@genkit-ai/googleai` replaced | `docs/DEPENDENCY_DECISIONS.md` |

---

## Testing Strategy

### Current State
- **Characterization tests**: Lock in current behavior (including bugs) — `src/services/calendar.test.ts`
- **No unit/integration/e2e tests**: To be added in Phase 9+

### Planned (Phase 9+)
| Layer | Tool | Scope |
|-------|------|-------|
| Unit | Vitest | Pure functions, Zod schemas, utilities |
| Component | React Testing Library + Vitest | UI components in isolation |
| Integration | Vitest + Testcontainers | Server Actions, DB operations |
| E2E | Playwright | Critical user flows (login, create transaction, AI categorize) |
| Contract | Pact | API contracts (if external consumers) |

### Test Conventions
- **Colocation**: `__tests__/` next to source or `*.test.ts` alongside `*.ts`
- **Naming**: `describe('feature', () => { it('should...', () => {}) })`
- **AAA pattern**: Arrange, Act, Assert
- **No implementation details**: Test behavior, not internals
- **Characterization tests**: Keep until real implementation replaces stub

---

## Environment Variables

| Variable | Required | Description | Default |
|----------|----------|-------------|---------|
| `GOOGLE_GENAI_API_KEY` | Yes (AI) | Google AI Studio API key | — |
| `DATABASE_URL` | Yes (prod) | PostgreSQL/Firestore connection | — |
| `NEXT_PUBLIC_APP_URL` | Yes | Public app URL for auth/callbacks | `http://localhost:3000` |
| `AUTH_SECRET` | Yes (auth) | NextAuth.js secret | — |
| `NODE_ENV` | No | Runtime environment | `development` |

---

## Security Checklist

- [ ] No secrets in code (use env vars, `.env.local` for local)
- [ ] Server Actions validate input with Zod
- [ ] API routes (if any) use `edge` runtime where possible
- [ ] CSP headers configured in `next.config.ts`
- [ ] Rate limiting on AI endpoints
- [ ] Authentication on all dashboard routes
- [ ] CSRF protection (Next.js built-in for Server Actions)
- [ ] Dependency scanning (`npm audit`, Dependabot)

---

## Performance Budgets

| Metric | Target | Tool |
|--------|--------|------|
| First Load JS (shared) | < 150 kB | `next build` output |
| LCP | < 2.5s | Lighthouse |
| TTI | < 3.5s | Lighthouse |
| CLS | < 0.1 | Lighthouse |
| Docker runtime image | < 200 MB | `docker images` |

---

## Adding New Features

### Checklist for Every Feature
1. **Route**: Add page in correct route group `(dashboard)/feature/page.tsx`
2. **Layout**: Extend dashboard layout or create new layout.tsx
3. **Types**: Define Zod schema in `lib/validations/feature.ts`
4. **Service**: Add service function in `services/feature.ts`
5. **Server Action**: Create `actions/feature.ts` with Zod validation
6. **UI**: Build form/components using shadcn/ui + RHF + Zod
7. **Query**: Add TanStack Query hook in `hooks/use-feature.ts`
8. **Tests**: Add characterization → unit → integration tests
9. **Docs**: Update relevant docs (`ARCHITECTURE.md`, `IMPROVEMENT_ROADMAP.md`)

### AI Feature Checklist
1. **Flow**: Add in `ai/flows/feature.ts` with typed schemas
2. **Prompt**: Use `ai.definePrompt()` with clear instructions
3. **Server Action**: Wrap flow call with Zod validation
4. **Rate limit**: Add per-user/IP limiting
5. **Error handling**: Graceful degradation (fallback to manual input)
6. **Observability**: Log flow execution (success/failure/latency)

---

## Debugging

### Docker
```bash
# Inspect test stage failure
docker build --target test . --progress=plain

# Shell into deps stage
make shell

# View build logs
docker build --target build . 2>&1 | less
```

### Local
```bash
# Type-check only
npx tsc --noEmit

# Lint only
npx next lint

# Run single test file
npx tsx --test src/services/calendar.test.ts
```

---

## Common Tasks

### Add a shadcn/ui Component
```bash
# In deps stage shell (has all tooling)
npx shadcn@latest add <component-name>
# Component lands in src/components/ui/
```

### Update Dependencies
```bash
# Check outdated
npm outdated

# Update (test in Docker first!)
npm update
make verify  # Must pass
```

### Add Environment Variable
1. Add to `.env.example` (documentation)
2. Add to `.env.local` (local dev)
3. Add to deployment platform (Vercel, Fly.io, etc.)
4. Validate in code with Zod (`z.string().min(1)`)

---

## References

- `docs/ARCHITECTURE.md` — Current architecture diagram + decisions
- `docs/DEPENDENCY_DECISIONS.md` — Why each dependency version was chosen
- `docs/IMPROVEMENT_ROADMAP.md` — Phased improvement plan
- `docs/TECHNICAL_DEBT.md` — Known issues + remediation
- `docs/REPOSITORY_AUDIT.md` — Initial audit findings
- `PROMPT.md` — AI assistant prompt template for this project
- `Makefile` — All Docker commands
- `Dockerfile` — Multi-stage build definition
- `.githooks/pre-commit` — Pre-commit hooks (to enhance)

---

## Escalation

When uncertain about:
- **Architecture changes** → Check `docs/ARCHITECTURE.md` decision log
- **Dependency upgrades** → Check `docs/DEPENDENCY_DECISIONS.md`
- **Breaking changes** → Run `make verify` in Docker first
- **AI/Genkit issues** → Check `.agents/skills/developing-genkit-js/references/`

**Never**:
- Use `--legacy-peer-deps` or `--force`
- Skip `make verify` before pushing
- Add `any` type without `// TODO: justify` comment
- Modify generated shadcn/ui components directly (extend via composition)
- Commit secrets or `.env.local`