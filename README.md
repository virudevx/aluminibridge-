# AlumniBridge

**Turn static campus alumni directories into a consent-first, explainable career-introduction network.**

- **Hackathon Theme:** Campus & Industries | Build Smarter Ecosystems
- **Chosen Vertical:** Campus (Alumni Networking, Mentorship & Career Access)
- **Live Demo:** `[Deployment Link Placeholder — Add your public Vercel URL after deployment]`

---

## Problem Statement

Most colleges maintain static spreadsheets or fragmented social groups listing alumni names and companies, yet students struggle to convert those lists into meaningful guidance. Cold `"Please refer me"` messages go unanswered, alumni get overwhelmed by unfocused DMs, and students receive zero feedback on *why* an alumnus is relevant or how to start a respectful conversation.

---

## Solution Overview

**AlumniBridge** replaces guesswork with a deterministic, transparent matching and guided outreach workflow built around **alumni consent and monthly capacity protection**:

1. **Zero-Friction Student Onboarding (`/onboarding` & `/onboarding?demo=1`):** Students enter target companies, roles, technical skills, preferred cities/remote flexibility, and a networking goal—or try a 1-click **Demo Profile**.
2. **Deterministic Explainable Matching Engine (`POST /api/matches`):** Ranks opted-in, verified, available alumni below their monthly request cap on a `0–100` scale using objective-weighted presets (`company`, `role`, `skills`, `location`, `affinity`). When no exact match scores above 35, concrete recovery suggestions (`Add city`, `Add role`, `Add skill`) guide the student instead of showing a dead end.
3. **Shared-Context Warm-Intro Graph (`/matches/[id]`):** Lazy-loaded interactive SVG diagram highlighting shared skills, target company/role context, campus, and location—explicitly clarifying shared context without fabricating mutual acquaintances.
4. **Guidance-First Outreach Composer & One-Tap Handoff (`/outreach/[id]` & `POST /api/outreach/handoff`):** Generates editable, referral-safe drafts (`email`, `network_note`, `whatsapp`) and provides deep-link handoffs to **WhatsApp (`wa.me`)**, **Gmail / `mailto:`**, and **LinkedIn** (copy-to-clipboard + profile open, with accessible manual-copy modal fallback).
5. **Honest Outreach Tracker (`/saved`):** Moving a draft to external apps sets status to **Opened in channel** and prompts *"Did you send it?"*; only student confirmation marks **Contacted** and increments alumnus request capacity once.
6. **Privacy-First Alumni Opt-In (`/alumni/join`):** Alumni control per-channel toggles (`WhatsApp`, `Email`, `LinkedIn`), preferred channel badges, and monthly caps (`0–50`). Private fields (`email`, `preferredContactMethod`, `whatsappNumber`, `linkedinUrl`) are stripped server-side by `toPublicAlumni` and never displayed in student UI.
7. **Responsive, Theme-Aware UI:** Light/dark mode toggle (`ThemeToggle`), WCAG AA contrast, `prefers-reduced-motion` support, debounced search filtering, and paginated results.

---

## Architecture & Flow

```mermaid
flowchart TD
  Student["Student Browser (/onboarding, /matches, /outreach, /saved)"]
  Theme["Light/Dark Theme & Local Browser Store"]
  API["Next.js App Router API (/api/matches, /api/outreach, /api/outreach/handoff, /api/interactions, /api/alumni/join)"]
  Guard["lib/api/request.ts (Zod Validation, Body Size Cap, Rate Limiting)"]
  Engine["lib/matching/score.ts (Weighted Scoring, Alias Normalization, Graph Paths)"]
  Privacy["toPublicAlumni Privacy Stripper (Removes PII before Response)"]
  Repo["lib/data/repository.ts (Demo Mode Seed / Supabase Adapter)"]
  External["External Channels (wa.me, Gmail Compose / mailto:, LinkedIn Profile)"]

  Student --> Theme
  Student --> API
  API --> Guard
  Guard --> Engine
  Guard --> Repo
  Repo --> Privacy
  Privacy --> Student
  Engine --> Student
  API --> External
```

---

## Screenshots & Demo Walkthrough

> Replace these placeholders with actual captures from your running deployment before submission:

| Screen | Capture Placeholder |
| --- | --- |
| Home & 30-Second Judge Quick-Start (`/`) | `![Home Quick-Start](./docs/screenshots/home.png)` |
| Ranked Matches & Score Breakdown (`/matches`) | `![Ranked Matches](./docs/screenshots/matches.png)` |
| Shared-Context SVG Graph (`/matches/[id]`) | `![Shared-Context Graph](./docs/screenshots/graph.png)` |
| Guided Composer & One-Tap Handoff (`/outreach/[id]`) | `![Outreach Handoff](./docs/screenshots/outreach.png)` |
| Saved Connections Tracker (`/saved`) | `![Saved Tracker](./docs/screenshots/saved.png)` |

### 30-Second Judge Quick-Start

1. Open `/` and click **Try Demo** (or **1. Instant Demo Match**).
2. Click **Find My Alumni Matches** to rank the 28-profile seeded pool (`Demo Mode` runs 100% locally with zero login).
3. Open **View Match & Graph** on rank #1 to inspect the deterministic `0–100` score breakdown and SVG graph.
4. Click **Draft Outreach Message**, test **Send via WhatsApp / Gmail / LinkedIn**, and inspect status updates in **Saved** (`/saved`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js `16.5.1` (App Router, Turbopack) + React `19.3.1` + TypeScript |
| Styling & Icons | Tailwind CSS `4.3.3` + `lucide-react` |
| Validation & Safety | `zod` `4.6.7`, per-endpoint rate limiting, strict CSP & security headers |
| Testing & A11y | `vitest` (`jsdom` + `node`), `@testing-library/react`, `axe-core`, `@vitest/coverage-v8` |
| Formatting & Linting | ESLint (`eslint-config-next`), Prettier, `tsc --noEmit` |
| Persistence (Optional) | PostgreSQL / Supabase migrations (`supabase/migrations/`) with local fallback |

---

## Setup & Run Instructions (Tested From Scratch)

```bash
# 1. Install exact dependencies
npm ci

# 2. (Optional) Copy environment template if connecting Supabase or OpenAI
cp .env.example .env.local

# 3. Start local development server (Demo Mode works with zero config)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To run a full production build locally:

```bash
npm run build
npm run start
```

If deploying with PostgreSQL/Supabase persistence, apply migrations in order:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_outreach_handoff.sql`
3. Optional seed: `supabase/seed.sql`

---

## Environment Variables

All environment variables are optional for **Demo Mode** (see [.env.example](.env.example)):

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public / Client | Optional Supabase project URL when enabling cloud persistence |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public / Client | Optional Supabase anonymous key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Optional service key for server-side Supabase operations |
| `OPENAI_API_KEY` | Server-only | Optional key for optional AI phrasing refinement (app remains 100% functional without it) |

---

## Verification, Testing & CI

```bash
npm run format:check   # Prettier check across repository
npm run lint           # ESLint (0 warnings/errors expected)
npm run typecheck      # next typegen && tsc --noEmit
npm test               # Vitest unit, API contract, component, & axe-core accessibility suite
npm run test:coverage  # Vitest with V8 coverage report
npm run build          # Next.js production build
```

GitHub Actions workflow in `.github/workflows/ci.yml` automatically runs formatting, lint, typecheck, tests, and build on pushes and PRs to `main`.

---

## Project Structure

```text
.
├── app/                     # Next.js App Router pages and API route handlers
│   ├── about/               # Matching methodology & privacy transparency page
│   ├── alumni/join/         # Alumni opt-in & per-channel consent page
│   ├── api/                 # matches, outreach, outreach/handoff, interactions, alumni/join
│   ├── matches/             # Ranked explorer & [id] detail/graph route
│   ├── onboarding/          # Multi-step student preference form & demo loader
│   ├── outreach/[id]/       # Deterministic draft composer & handoff console
│   └── saved/               # Connection pipeline tracker
├── components/              # Modular Client & UI components
│   ├── alumni/              # AlumniJoinForm & ChannelConsentSection
│   ├── forms/               # OnboardingWizard
│   ├── graph/               # Lazy-loaded SharedContextGraph SVG component
│   ├── layout/              # SiteHeader, SiteFooter, ThemeToggle, PageShell
│   ├── matches/             # MatchesExplorer, MatchCard, MatchDetailView, ScoreBreakdownPanel
│   ├── outreach/            # OutreachComposer, SendViaPanel, ManualCopyModal, SavedConnectionsBoard
│   └── ui/                  # Shared Alert, Badge, Button, Card, EmptyState, Field, SkillChip, Toast
├── lib/                     # Pure matching engine, validation schemas, handoff builders, repository
├── supabase/                # PostgreSQL schema migrations & seed SQL
├── tests/                   # Matching, normalization, outreach, handoff, API, and component+axe tests
├── CONTRIBUTING.md          # Contribution & verification guidelines
└── LICENSE                  # MIT License
```

---

## Assumptions, Limitations & Future Scope

### Assumptions
- Campus demo mode uses **28 clearly labelled fictional alumni profiles** (with dummy `@example.com` emails and `null` phone/LinkedIn URLs) so judges can test the entire workflow safely without real PII or third-party credentials.
- Outreach handoff intentionally keeps students in control of pressing Send inside WhatsApp, Gmail, or LinkedIn rather than sending automated messages.

### Known Limitations
- **LinkedIn deep links:** LinkedIn offers no public URL scheme to pre-fill a direct message body, so **Copy and open LinkedIn** copies the draft to clipboard first and displays an explicit paste banner.
- **Demo Mode state persistence:** Student preferences, saved connections, and pending alumni opt-in records use browser `localStorage` + server in-memory state when Supabase credentials are not configured; restarting the server resets in-memory demo capacity increments.
- **No external OAuth / authentication in Demo Mode:** Single-campus demo assumes no multi-tenant university SSO login barrier so judges can evaluate immediately.

### Future Scope
- University SSO (`*.edu` / institutional Google Workspace) verification badge for newly opted-in alumni.
- Persistent Supabase Row-Level Security (RLS) synchronization across student and alumni dashboards.
- Scheduled semesterly check-ins to let alumni renew or pause mentoring availability in one click.

---

## License

Licensed under the [MIT License](LICENSE).
