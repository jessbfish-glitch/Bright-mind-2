# RCA — Build failure (run ac16bed4-56fa-416c-bafb-c6f5d7d16d6f)

## Summary
The redeploy failed at the `build_image` step during the frontend compile (`yarn build`). This is a **source-code syntax error**, not a manifest, infra, or secrets issue.

## Failing step
`build_image` → Cloud Build step #2 "docker-build" → `[frontend-build 12/13] ... yarn install && yarn build` exited with code 1.

## Exact error (from Cloud Build log tail)
```
Failed to compile.
[eslint]
src/components/book-builder/PrintPreview.jsx
Syntax error: Identifier 'ChecklistSheet' has already been declared. (9:9)
error Command failed with exit code 1.
```

## Proof (verified in eph sandbox against this run's source)
File: `frontend/src/components/book-builder/PrintPreview.jsx`

Duplicate import — lines 8 and 9 are identical:
```
8:import { ChecklistSheet, checklistSteps } from '@/components/book-builder/PrintChecklist';
9:import { ChecklistSheet, checklistSteps } from '@/components/book-builder/PrintChecklist';
```
`ChecklistSheet` (and `checklistSteps`) is therefore declared twice → the compile aborts.

There is also a duplicated `.concat(...)` fragment on line 167:
```
167: ...).concat(cover.guideSheet ? [<ChecklistSheet ... />] : []).concat(cover.guideSheet ? [<ChecklistSheet ... />] : [])
```
This looks like an accidental copy-paste (same edit that duplicated the import). It is not what the compiler aborts on, but it is almost certainly unintended and should be cleaned up in the same edit.

## Fix (Code — E1 must apply, then redeploy)
1. In `frontend/src/components/book-builder/PrintPreview.jsx`, delete the duplicate import on line 9 (keep a single `import { ChecklistSheet, checklistSteps } from '@/components/book-builder/PrintChecklist';`).
2. Remove the duplicated `.concat(cover.guideSheet ? [<ChecklistSheet ... />] : [])` on line 167 so it appears only once.
3. Re-run the deploy.

## Not the cause
- Not a manifest issue (Dockerfile/entrypoint/nginx unchanged; the FARM template compiled fine on prior runs).
- Not secrets, tier, OOM, or DNS — the failure is a pre-runtime compile error.
