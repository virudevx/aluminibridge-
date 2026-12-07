// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { MatchCard } from "@/components/matches/MatchCard";
import { SharedContextGraph } from "@/components/graph/SharedContextGraph";
import { SendViaPanel } from "@/components/outreach/SendViaPanel";
import { SavedConnectionsBoard } from "@/components/outreach/SavedConnectionsBoard";
import { STORAGE_UPDATED_EVENT, upsertSavedMatch } from "@/lib/data/browser-store";
import { DEMO_ALUMNI, toPublicAlumni } from "@/lib/demo-data/alumni";
import { DEMO_STUDENT_PREFERENCES } from "@/lib/demo-data/student";
import { rankMatches } from "@/lib/matching/score";

describe("UI Components & Accessibility (Phase 2)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.dispatchEvent(new CustomEvent(STORAGE_UPDATED_EVENT));
  });

  afterEach(() => {
    cleanup();
  });

  it("renders MatchCard cleanly, toggles breakdown, fires callbacks, and has zero axe violations", async () => {
    const response = rankMatches(DEMO_STUDENT_PREFERENCES, DEMO_ALUMNI);
    const match = response.matches[0];
    const onToggleSave = vi.fn();
    const onFeedback = vi.fn();

    const { container } = render(
      <MatchCard
        match={match}
        rank={1}
        weights={response.meta.weights}
        isSaved={false}
        onToggleSave={onToggleSave}
        onFeedback={onFeedback}
      />
    );

    expect(screen.getByText(match.alumni.fullName)).toBeTruthy();
    expect(screen.getByText(String(match.score))).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /show score breakdown/i }));
    expect(screen.getByText(/Hide score breakdown/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /^save$/i }));
    expect(onToggleSave).toHaveBeenCalledWith(match);

    fireEvent.click(
      screen.getByRole("button", {
        name: new RegExp(`Mark ${match.alumni.fullName} as relevant`, "i"),
      })
    );
    expect(onFeedback).toHaveBeenCalledWith(match.alumniId, true);

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });

  it("renders SharedContextGraph with accessible SVG and zero axe violations", async () => {
    const response = rankMatches(DEMO_STUDENT_PREFERENCES, DEMO_ALUMNI);
    const match = response.matches[0];

    const { container } = render(
      <SharedContextGraph
        studentName={DEMO_STUDENT_PREFERENCES.fullName}
        studentContext={`${DEMO_STUDENT_PREFERENCES.department} '${String(
          DEMO_STUDENT_PREFERENCES.graduationYear
        ).slice(-2)}`}
        alumniName={match.alumni.fullName}
        alumniContext={`${match.alumni.jobTitle} · ${match.alumni.company}`}
        paths={match.graphPaths}
      />
    );

    const svg = screen.getByRole("img", {
      name: new RegExp(
        `Shared context graph connecting ${DEMO_STUDENT_PREFERENCES.fullName} and ${match.alumni.fullName}`,
        "i"
      ),
    });
    expect(svg).toBeTruthy();

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });

  it("SendViaPanel enforces per-channel consent visibility and renders confirmation prompt", async () => {
    const alumniOnlyEmail = {
      ...toPublicAlumni(DEMO_ALUMNI[0]),
      whatsappConsent: false,
      emailConsent: true,
      linkedinConsent: false,
      preferredChannel: "email" as const,
    };
    const onSendVia = vi.fn();
    const onConfirmSent = vi.fn();
    const onDismissPrompt = vi.fn();

    const { container } = render(
      <SendViaPanel
        alumni={alumniOnlyEmail}
        alumniFirstName={alumniOnlyEmail.fullName.split(" ")[0] ?? "Alumni"}
        hasDraftContent={true}
        isGenerating={false}
        isOverHardLimit={false}
        isHandingOff={null}
        demoTestPhone=""
        handoffBanner={{
          instruction: "Opened Gmail compose window with your draft.",
          warnings: [],
          effectiveChannel: "gmail",
          awaitingConfirmation: true,
        }}
        onDemoTestPhoneChange={vi.fn()}
        onSendVia={onSendVia}
        onConfirmSent={onConfirmSent}
        onDismissPrompt={onDismissPrompt}
      />
    );

    expect(screen.queryByText(/Send via WhatsApp/i)).toBeNull();
    expect(screen.queryByText(/Copy and open LinkedIn/i)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Open this message in Gmail/i }));
    expect(onSendVia).toHaveBeenCalledWith("gmail", "gmail");

    expect(screen.getByText(/Did you send it\?/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Yes, mark as contacted/i }));
    expect(onConfirmSent).toHaveBeenCalledTimes(1);

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });

  it("SavedConnectionsBoard handles empty state, paginates >10 items, and passes axe audit", async () => {
    const response = rankMatches(DEMO_STUDENT_PREFERENCES, DEMO_ALUMNI, {
      limit: 15,
    });
    const { container, rerender } = render(<SavedConnectionsBoard />);
    expect(screen.getByText(/No saved connections yet/i)).toBeTruthy();

    for (const ranked of response.matches.slice(0, 12)) {
      upsertSavedMatch({
        alumniId: ranked.alumniId,
        alumniName: ranked.alumni.fullName,
        alumniCompany: ranked.alumni.company,
        alumniRole: ranked.alumni.jobTitle,
        alumniCity: ranked.alumni.city,
        score: ranked.score,
        breakdown: ranked.breakdown,
        reasons: ranked.reasons,
        sharedSkills: ranked.sharedSkills,
        status: "saved",
      });
    }

    rerender(<SavedConnectionsBoard />);
    const showMoreBtn = screen.getByRole("button", {
      name: /Show more connections/i,
    });
    expect(showMoreBtn).toBeTruthy();
    fireEvent.click(showMoreBtn);
    expect(screen.queryByRole("button", { name: /Show more connections/i })).toBeNull();

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });
});
