## Summary
Reconcile worktree → repos per Landmark Rule #17.

## Changes
- Add tsx to devDependencies for reliable TypeScript test execution
- Change test script to use `npx tsx --test`
- Update Dockerfile test stage to use `npx tsx --test`
- Fix TypeScript errors in `src/app/page.tsx`:
  - Add `Appointment` type annotation to `useState`
  - Use `Link` with `asChild` for `SidebarMenuButton` navigation
- Add `public/.gitkeep` for Docker COPY compatibility

## Verification
- `docker build --target test` passes (4 tests pass)
- `docker build --target build` passes (production build succeeds)
- `docker build --target runtime` passes (runtime image builds)

## Follow-up
After merge, delete the worktree folder per plan.