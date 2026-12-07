"use client";

import { isValidLinkedInProfileUrl, normalisePhone } from "@/lib/outreach/handoff";
import type { PreferredHandoffChannel } from "@/lib/types/domain";
import { FieldWrapper, TextInput } from "@/components/ui/Field";

interface ChannelConsentSectionProps {
  whatsappConsent: boolean;
  whatsappNumber: string;
  emailConsent: boolean;
  linkedinConsent: boolean;
  linkedinUrl: string;
  preferredChannel: PreferredHandoffChannel | null;
  fieldErrors: Record<string, string>;
  onWhatsappConsentChange: (checked: boolean) => void;
  onWhatsappNumberChange: (val: string) => void;
  onEmailConsentChange: (checked: boolean) => void;
  onLinkedinConsentChange: (checked: boolean) => void;
  onLinkedinUrlChange: (val: string) => void;
  onPreferredChannelChange: (channel: PreferredHandoffChannel | null) => void;
  onSetFieldError: (field: string, error: string | null) => void;
}

const PREFERRED_CHANNEL_OPTIONS: ReadonlyArray<{
  value: PreferredHandoffChannel | null;
  label: string;
}> = [
  { value: "email", label: "Email" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "linkedin", label: "LinkedIn" },
  { value: null, label: "No preference" },
];

/**
 * Per-channel outreach consent controls on the Alumni Opt-In Form.
 * Private phone/email/LinkedIn inputs remain hidden from public student views.
 */
export function ChannelConsentSection({
  whatsappConsent,
  whatsappNumber,
  emailConsent,
  linkedinConsent,
  linkedinUrl,
  preferredChannel,
  fieldErrors,
  onWhatsappConsentChange,
  onWhatsappNumberChange,
  onEmailConsentChange,
  onLinkedinConsentChange,
  onLinkedinUrlChange,
  onPreferredChannelChange,
  onSetFieldError,
}: ChannelConsentSectionProps) {
  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-[#0F172A]">
          How students can reach you
        </h3>
        <p className="text-xs text-[#475569]">
          Unchecked channels stay completely hidden from students. Private values are
          never displayed as text in the student interface.
        </p>
      </div>

      <div className="space-y-3">
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#111827]">
            <input
              type="checkbox"
              checked={whatsappConsent}
              onChange={(e) => onWhatsappConsentChange(e.target.checked)}
              className="h-4 w-4 accent-[#2563EB]"
            />
            <span>Students may message me on WhatsApp</span>
          </label>
          <p className="text-xs text-[#475569]">
            Your number is never shown in student cards. It is embedded only inside the
            wa.me click-to-chat URL when a matched student clicks Send (which by
            WhatsApp&apos;s design contains the number).
          </p>
          {whatsappConsent ? (
            <FieldWrapper
              id="alumni-whatsapp-number"
              label="WhatsApp phone number (optional in demo)"
              hint={
                whatsappNumber.trim()
                  ? normalisePhone(whatsappNumber)
                    ? `Normalised format: ${normalisePhone(whatsappNumber)}`
                    : "Include country code or 10-digit mobile number"
                  : "Leave blank to use no-recipient wa.me fallback."
              }
              error={fieldErrors.whatsappNumber}
            >
              <TextInput
                id="alumni-whatsapp-number"
                type="tel"
                value={whatsappNumber}
                onChange={(e) => {
                  const val = e.target.value;
                  onWhatsappNumberChange(val);
                  if (val.trim() && !normalisePhone(val)) {
                    onSetFieldError(
                      "whatsappNumber",
                      "Enter a valid phone number (8–15 digits, e.g., +91 98765 43210)."
                    );
                  } else {
                    onSetFieldError("whatsappNumber", null);
                  }
                }}
                placeholder="e.g., +91 98765 43210"
                hasError={Boolean(fieldErrors.whatsappNumber)}
              />
            </FieldWrapper>
          ) : null}
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-1.5">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#111827]">
            <input
              type="checkbox"
              checked={emailConsent}
              onChange={(e) => onEmailConsentChange(e.target.checked)}
              className="h-4 w-4 accent-[#2563EB]"
            />
            <span>Students may email me (uses your private contact email above)</span>
          </label>
          <p className="text-xs text-[#475569]">
            Your email is never displayed to students as text. It is placed inside the
            Gmail or mailto handoff link only when you have capacity.
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#111827]">
            <input
              type="checkbox"
              checked={linkedinConsent}
              onChange={(e) => onLinkedinConsentChange(e.target.checked)}
              className="h-4 w-4 accent-[#2563EB]"
            />
            <span>Students may message me on LinkedIn</span>
          </label>
          <p className="text-xs text-[#475569]">
            Your profile URL is never shown in student cards. It only opens when a matched
            student clicks Copy and open LinkedIn.
          </p>
          {linkedinConsent ? (
            <FieldWrapper
              id="alumni-linkedin-url"
              label="LinkedIn profile URL (optional)"
              hint="Must start with https://www.linkedin.com/in/ or https://linkedin.com/in/."
              error={fieldErrors.linkedinUrl}
            >
              <TextInput
                id="alumni-linkedin-url"
                type="url"
                value={linkedinUrl}
                onChange={(e) => {
                  const val = e.target.value;
                  onLinkedinUrlChange(val);
                  if (val.trim() && !isValidLinkedInProfileUrl(val)) {
                    onSetFieldError(
                      "linkedinUrl",
                      "Enter a valid profile URL starting with https://www.linkedin.com/in/."
                    );
                  } else {
                    onSetFieldError("linkedinUrl", null);
                  }
                }}
                placeholder="https://www.linkedin.com/in/your-handle"
                hasError={Boolean(fieldErrors.linkedinUrl)}
              />
            </FieldWrapper>
          ) : null}
        </div>
      </div>

      <fieldset className="space-y-2 pt-1">
        <legend className="text-xs font-semibold text-[#0F172A]">
          Preferred outreach channel (shown as a badge to students)
        </legend>
        <div className="flex flex-wrap gap-3 text-xs">
          {PREFERRED_CHANNEL_OPTIONS.map((opt) => (
            <label
              key={String(opt.value)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[#111827]"
            >
              <input
                type="radio"
                name="preferredChannel"
                checked={preferredChannel === opt.value}
                onChange={() => onPreferredChannelChange(opt.value)}
                className="accent-[#2563EB]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
