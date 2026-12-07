# AlumniBridge

**Vertical:** Campus  
**Category:** Alumni networking and career access  

AlumniBridge turns a static campus alumni list into an explainable career-introduction network. Students enter their target companies, desired roles, skills, preferred locations, and networking objective; AlumniBridge ranks opted-in and available alumni using a deterministic, explainable matching engine, shows the shared context via a warm-intro graph, helps draft respectful guidance-first outreach, hands off drafts cleanly to consented external apps, and lets students track connection statuses.

## Locked MVP Scope

### Must-Have Features (Core MVP)
1. **Demo Mode (No Sign-In Required):** Pre-filled demo student profile and 28 fictional, clearly labelled alumni profiles across 10 companies, 8 role families, 6 cities/Remote, and 30+ skills.
2. **Student Preference Form (`/onboarding`):** Multi-step onboarding capturing academic background, skills, target companies, target roles, preferred cities/remote preference, and networking objective.
3. **Explainable Matching Engine (`POST /api/matches`):** Deterministic TypeScript scoring engine (0–100) with objective-specific weight presets, availability & capacity gating, truthful reasons, and no-match recovery guidance.
4. **Ranked Match Results (`/matches` & `/matches/[id]`):** Top recommendations with score breakdown, shared skills, help topics, and explanations.
5. **Shared-Context Connection Graph:** Lightweight SVG graph connecting student, alumnus, target company, role, skills, and city (without inventing mutual acquaintances).
6. **Personalised Outreach Generator & One-Tap Handoff (`/outreach/[id]`):** Deterministic, template-based outreach drafts across channels and tones with referral-safe guidance-first phrasing, plus one-tap deep-link handoff to **WhatsApp**, **Gmail / mailto**, and **LinkedIn**.
7. **Saved Matches & Status Tracking (`/saved`):** Save matched alumni and track outreach status (`saved`, `draft_prepared`, `opened_in_channel`, `contacted`, `replied`, `follow_up_needed`, `closed`).
8. **Responsive, Accessible Interface:** Mobile- and desktop-ready layout with keyboard navigation, visible focus states, and accessible contrast.

### Should-Have Features Included
- Thin alumni opt-in form (`/alumni/join`) with explicit visibility consent, per-channel reachability toggles, and monthly capacity caps (`0–50`)
- Match-objective presets and live result filtering
- Copy-to-clipboard with channel-specific soft character counters and accessible feedback
- Match relevance feedback and saved/contacted summary counts

### Explicitly Out of Scope
- LinkedIn scraping or automated social-network messaging
- Real-time chat or video calling
- Calendar booking
- Native Android or iOS applications
- Payment functionality
- Complex administrator permissions or multi-campus tenancy
- Vector databases or custom-trained machine-learning models
- Large unverified alumni datasets or automated referral requests
- Public display of private alumni contact details (emails, phone numbers, LinkedIn URLs)

## Send via WhatsApp, Gmail and LinkedIn

AlumniBridge drafts the personalised message, then hands it off to the channel the alumnus explicitly consented to using **deep-link handoff** (`POST /api/outreach/handoff` + [lib/outreach/handoff.ts](lib/outreach/handoff.ts)). **AlumniBridge never sends messages automatically on the student's behalf**—the student reviews the final draft inside the target app and presses Send themselves.

- **Per-channel alumni consent & privacy:** Alumni independently toggle WhatsApp, Email, and LinkedIn consent on `/alumni/join` and may set a preferred channel. Channels without consent are hidden from the student UI (`403 CHANNEL_NOT_CONSENTED` server-side). Private contact values (`email`, `whatsappNumber`, `linkedinUrl`) are excluded from public views (`alumni_public`) and never appear as text in student UI or public match responses.
- **WhatsApp (`https://wa.me/...`):** Normalises international numbers (`normalisePhone`, default country code `91`, 8–15 digits, no `+` sign) and URL-encodes line breaks (`\n`). Note that WhatsApp's click-to-chat URL necessarily includes the recipient phone number when one is on file; alumni who omit a phone number or test in Demo Mode use the no-recipient `https://wa.me/?text=...` link where WhatsApp asks the sender to choose a contact.
- **Gmail & Default Mail App (`mailto:`):** Uses the best-effort Gmail web compose URL (`https://mail.google.com/mail/?view=cm&fs=1&...`) with `subject` and `body` encoded separately, alongside a **Use default mail app (`mailto:`)** button. If the Gmail compose URL exceeds 2,000 characters, the server automatically falls back to `mailto:` and returns a warning.
- **LinkedIn Platform Limitation (Copy-then-Open):** LinkedIn provides **no public URL** that opens a direct message with pre-filled body text, and its Messaging API is restricted to approved partners. To stay compliant and reliable, **Copy and open LinkedIn** copies the draft to the clipboard inside the user click gesture (falling back to a manual Select-all dialog if clipboard access is blocked), opens the alumnus's validated `/in/` profile URL (or LinkedIn people search in Demo Mode), and displays an on-screen paste banner.
- **Capacity, Rate Limits & Honest Tracking:** Server-side checks enforce monthly alumni request limits (`409 ALUMNI_AT_CAPACITY`) and rate limits (**10 handoffs per student per hour** and **3 per student-alumnus pair per day**, `429 RATE_LIMITED`; in-memory store for Demo Mode). Triggering a handoff moves the match to **Opened in channel** (`opened_in_channel`) and asks *"Did you send it?"*—only clicking **Yes, mark as contacted** sets `contacted_at` and increments `current_requests` once.
- **Demo Mode Placeholders:** Demo alumni use `@example.com` addresses, `whatsappNumber: null` (`wa.me/?text=`), and `linkedinUrl: null` (LinkedIn people search), plus an optional session-only **Test WhatsApp with my own number** field on `/outreach/[id]` that is never saved.

## Tech Stack
- **Framework:** Next.js 16 (App Router) + TypeScript
- **Styling:** Tailwind CSS v4
- **Validation:** Zod
- **Testing:** Vitest
- **Icons:** Lucide React
- **Database Schema Ready:** Supabase PostgreSQL migrations (`supabase/migrations/`) with local TypeScript + browser storage fallback for zero-setup Demo Mode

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
npm test
npm run build
```

## 90-Second Demonstration Script
1. **0–15s (Problem):** Open `/` and explain how static campus directories leave students guessing whom to ask and sending cold *"Please refer me"* messages.
2. **15–30s (Profile Context):** Click **Try Demo** (`/onboarding?demo=1`) to load Aarav Kulkarni's profile targeting Frontend roles at Microsoft and Atlassian, then click **Find My Alumni Matches**.
3. **30–50s (Intelligent Matching):** On `/matches`, show ranked opted-in alumni with 0–100 scores, shared skills, availability slots, and truthful explanations.
4. **50–65s (Shared-Context Graph):** Click **View Match & Graph** (`/matches/demo-alumni-01`) to show the score breakdown and SVG warm-intro paths connecting student and alumnus.
5. **65–75s (Outreach Draft):** Click **Draft Outreach Message** (`/outreach/demo-alumni-01`) and show the guidance-first editable message with channel-specific limits.
6. **75–85s (One-Tap Handoff):** Click **Send via WhatsApp**, **Open in Gmail**, or **Copy and open LinkedIn**, show the target app opening with the pre-filled/copied draft and the *"Did you send it?"* confirmation prompt, and confirm **Yes, mark as contacted**.
7. **85–90s (Value & Tracker):** Open `/saved` to verify the status updated to **Contacted** while protecting alumni privacy, consent, and capacity.

## Implementation Status
- **Phases 0–7 + Phase 6B (One-Tap Outreach Handoff):** Implemented and verified (`npm run lint`, `npm run typecheck`, `npm test`, `npm run build`).
