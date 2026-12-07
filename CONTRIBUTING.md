# Contributing to AlumniBridge

Thank you for helping improve AlumniBridge!

## Branch & Workflow Rules

- Keep work targeted and clean on `main` (or submit pull requests targeting `main` from a fork).
- Follow TypeScript strictness (`tsc --noEmit`), ESLint rules, and Prettier formatting.

## Local Verification Checklist

Before submitting any change, run the same checks enforced by `.github/workflows/ci.yml`:

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

## Privacy & Security Guidelines

- Never commit `.env` or real student/alumni personal contact details.
- Any private alumni fields (`email`, `preferredContactMethod`, `whatsappNumber`, `linkedinUrl`) must remain server-only and be stripped via `toPublicAlumni` before returning public objects.
- Keep external outreach consent checks enforced server-side inside `/api/outreach/handoff`.
- Update or add tests in `tests/` for matching, normalization, outreach, handoff URLs, API contracts, and UI accessibility (`axe-core`).
