# AlumniBridge

**Vertical:** Campus  
**Category:** Alumni networking and career access  

AlumniBridge turns a static campus alumni list into an explainable career-introduction network. Students enter their target companies, desired roles, skills, preferred locations, and networking objective; AlumniBridge ranks opted-in and available alumni using a deterministic, explainable matching engine, shows the shared context via a warm-intro graph, helps draft respectful guidance-first outreach, and lets students track connection statuses.

## Locked MVP Scope

### Must-Have Features (Core MVP)
1. **Demo Mode (No Sign-In Required):** Pre-filled demo student profile and at least 24 fictional, clearly labelled alumni profiles across multiple companies, roles, skills, and cities.
2. **Student Preference Form:** Multi-step onboarding capturing target companies, target roles, skills, preferred cities/remote preference, and networking objective.
3. **Explainable Matching Engine:** Deterministic TypeScript scoring engine (0–100) with objective-specific weight presets, availability & capacity gating, truthful reasons, and no-match recovery guidance.
4. **Ranked Match Results:** Top recommendations with score breakdown, shared skills, help topics, and explanations.
5. **Shared-Context Connection Graph:** Lightweight SVG graph connecting student, alumnus, target company, role, skills, and city (without inventing mutual acquaintances).
6. **Personalised Outreach Generator:** Deterministic, template-based outreach drafts across channels and tones with referral-safe guidance-first phrasing and editable text.
7. **Saved Matches & Status Tracking:** Save matched alumni and track outreach status (`saved`, `draft_prepared`, `contacted`, `replied`, `follow_up_needed`, `closed`).
8. **Responsive, Accessible Interface:** Mobile- and desktop-ready layout with keyboard navigation, visible focus states, and accessible contrast.

### Should-Have Features (Built Only After Core MVP Is Stable)
- Student profile editing
- Thin alumni opt-in form (`/alumni/join`) with explicit visibility consent and capacity controls
- Match-objective presets and result filtering
- Copy-to-clipboard with character counts and feedback
- Match relevance feedback and saved/contacted summary counts

### Explicitly Out of Scope (Not Built for Hackathon Submission)
- LinkedIn scraping or automated social-network messaging
- Real-time chat or video calling
- Calendar booking
- Native Android or iOS applications
- Payment functionality
- Complex administrator permissions or multi-campus tenancy
- Vector databases or custom-trained machine-learning models
- Large unverified alumni datasets or automated referral requests
- Public display of private alumni contact details (emails, phone numbers)

## Tech Stack (Phase 0 Foundation)
- **Framework:** Next.js (App Router) + TypeScript
- **Styling:** Tailwind CSS
- **Linting & Type Checking:** ESLint + `tsc --noEmit`

## Local Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Verify quality checks locally:

```bash
npm run lint
npm run typecheck
npm run build
```

## Implementation Status

- **Phase 0 (Repository and Scope Lock):** Clean Next.js TypeScript + Tailwind CSS foundation initialized on `main`.
