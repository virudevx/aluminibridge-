"use client";

import { Check, CheckCircle2, ExternalLink, Mail, MessageCircle } from "lucide-react";
import type { HandoffChannel, PublicAlumniProfile } from "@/lib/types/domain";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FieldWrapper, TextInput } from "@/components/ui/Field";

export interface HandoffBannerState {
  instruction: string;
  warnings: string[];
  effectiveChannel: HandoffChannel;
  awaitingConfirmation: boolean;
}

interface SendViaPanelProps {
  alumni: PublicAlumniProfile;
  alumniFirstName: string;
  hasDraftContent: boolean;
  isGenerating: boolean;
  isOverHardLimit: boolean;
  isHandingOff: HandoffChannel | null;
  demoTestPhone: string;
  handoffBanner: HandoffBannerState | null;
  onDemoTestPhoneChange: (value: string) => void;
  onSendVia: (channel: HandoffChannel, emailClient?: "gmail" | "mailto") => void;
  onConfirmSent: () => void;
  onDismissPrompt: () => void;
}

export function preferredLabel(channel: PublicAlumniProfile["preferredChannel"]): string {
  switch (channel) {
    case "whatsapp":
      return "WhatsApp";
    case "email":
      return "email";
    case "linkedin":
      return "LinkedIn";
    default:
      return "";
  }
}

/**
 * Renders consent-gated external handoff triggers (WhatsApp, Gmail, LinkedIn)
 * and the honest post-handoff confirmation prompt.
 */
export function SendViaPanel({
  alumni,
  alumniFirstName,
  hasDraftContent,
  isGenerating,
  isOverHardLimit,
  isHandingOff,
  demoTestPhone,
  handoffBanner,
  onDemoTestPhoneChange,
  onSendVia,
  onConfirmSent,
  onDismissPrompt,
}: SendViaPanelProps) {
  const hasAnyConsentedChannel =
    alumni.whatsappConsent || alumni.emailConsent || alumni.linkedinConsent;
  const actionsDisabled = !hasDraftContent || isGenerating || isOverHardLimit;

  return (
    <div className="space-y-4">
      <div className="space-y-3 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-[#0F172A]">
            Send via consented channel
          </p>
          {alumni.preferredChannel ? (
            <span className="text-xs text-[#0F766E]">
              Preferred by {alumniFirstName}:{" "}
              <strong>{preferredLabel(alumni.preferredChannel)}</strong>
            </span>
          ) : null}
        </div>

        {hasAnyConsentedChannel ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {alumni.whatsappConsent ? (
                <Button
                  variant="primary"
                  size="md"
                  className="bg-[#15803D] hover:bg-[#166534] text-white"
                  aria-label="Send this message via WhatsApp"
                  isLoading={isHandingOff === "whatsapp"}
                  disabled={actionsDisabled}
                  onClick={() => onSendVia("whatsapp")}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Send via WhatsApp
                </Button>
              ) : null}

              {alumni.emailConsent ? (
                <>
                  <Button
                    variant="primary"
                    size="md"
                    aria-label="Open this message in Gmail"
                    isLoading={isHandingOff === "gmail"}
                    disabled={actionsDisabled}
                    onClick={() => onSendVia("gmail", "gmail")}
                  >
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    Open in Gmail
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    aria-label="Open this message in default mail app"
                    isLoading={isHandingOff === "mailto"}
                    disabled={actionsDisabled}
                    onClick={() => onSendVia("mailto", "mailto")}
                  >
                    Use default mail app
                  </Button>
                </>
              ) : null}

              {alumni.linkedinConsent ? (
                <Button
                  variant="secondary"
                  size="md"
                  aria-label="Copy message and open LinkedIn"
                  isLoading={isHandingOff === "linkedin"}
                  disabled={actionsDisabled}
                  onClick={() => onSendVia("linkedin")}
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Copy and open LinkedIn
                </Button>
              ) : null}
            </div>

            {alumni.isDemo && alumni.whatsappConsent ? (
              <div className="max-w-sm">
                <FieldWrapper
                  id="demo-test-phone"
                  label="Test WhatsApp with my own number (optional, session only)"
                  hint="Held only in memory for testing wa.me; never saved."
                >
                  <TextInput
                    id="demo-test-phone"
                    type="tel"
                    value={demoTestPhone}
                    onChange={(e) => onDemoTestPhoneChange(e.target.value)}
                    placeholder="e.g., +91 98765 43210"
                  />
                </FieldWrapper>
              </div>
            ) : null}
          </div>
        ) : (
          <Alert variant="warning" title="No external channels opted in">
            <p className="text-xs">
              This alumnus has not enabled one-tap WhatsApp, Gmail, or LinkedIn handoffs.
              You can still copy and track your message below.
            </p>
          </Alert>
        )}
      </div>

      {handoffBanner ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-teal-200 bg-teal-50/90 p-4 space-y-3"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-[#0F766E]"
              aria-hidden="true"
            />
            <div className="space-y-1 text-sm text-[#0F172A]">
              <p className="font-semibold">{handoffBanner.instruction}</p>
              {handoffBanner.warnings.length > 0 ? (
                <ul className="list-disc pl-4 text-xs text-[#78350F] space-y-0.5">
                  {handoffBanner.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>

          {handoffBanner.awaitingConfirmation ? (
            <div className="flex flex-wrap items-center gap-2.5 border-t border-teal-200/80 pt-3">
              <span className="text-xs font-semibold text-[#0F172A]">
                Did you send it?
              </span>
              <Button variant="primary" size="sm" onClick={onConfirmSent}>
                <Check className="h-4 w-4" aria-hidden="true" />
                Yes, mark as contacted
              </Button>
              <Button variant="outline" size="sm" onClick={onDismissPrompt}>
                Not yet
              </Button>
            </div>
          ) : (
            <p className="text-xs font-medium text-[#15803D]">
              Saved connection tracker is up to date.
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
