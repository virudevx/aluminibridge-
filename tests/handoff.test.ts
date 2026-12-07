import { describe, expect, it } from "vitest";
import {
  HandoffValidationError,
  buildGmailLink,
  buildHandoff,
  buildLinkedInHandoff,
  buildMailtoLink,
  buildWhatsAppLink,
  isValidLinkedInProfileUrl,
  normalisePhone,
} from "@/lib/outreach/handoff";

describe("Outreach Deep-Link Handoff Builders (Section 10)", () => {
  it("1. normalisePhone handles +91, 0091, leading 0, spaces, dashes, and brackets", () => {
    expect(normalisePhone("+91 98765-43210")).toBe("919876543210");
    expect(normalisePhone("0091 (98765) 43210")).toBe("919876543210");
    expect(normalisePhone("09876543210", "91")).toBe("919876543210");
    expect(normalisePhone("9876543210", "91")).toBe("919876543210");
  });

  it("2. normalisePhone rejects fewer than 8 and more than 15 digits", () => {
    expect(normalisePhone("12345")).toBeNull();
    expect(normalisePhone("1234567")).toBeNull();
    expect(normalisePhone("+1234567890123456")).toBeNull();
  });

  it("3. buildWhatsAppLink encodes spaces, commas, line breaks, and emoji correctly", () => {
    const res = buildWhatsAppLink("Hi Riya,\nThanks! 👋", "+91 98765-43210");
    expect(res.url).toBe(
      `https://wa.me/919876543210?text=${encodeURIComponent("Hi Riya,\nThanks! 👋")}`
    );
    expect(res.mode).toBe("open_url");
    expect(res.warnings).toEqual([]);
  });

  it("4. buildWhatsAppLink with null phone produces wa.me/?text= and a warning", () => {
    const res = buildWhatsAppLink("Hello Riya, quick question.", null);
    expect(res.url.startsWith("https://wa.me/?text=")).toBe(true);
    expect(res.warnings.some((w) => w.includes("No WhatsApp number on file"))).toBe(
      true
    );
  });

  it("5. buildWhatsAppLink output never contains a raw + in the phone segment", () => {
    const res = buildWhatsAppLink("Hello!", "+91 98765 43210");
    expect(res.url.split("?")[0]).not.toContain("+");
  });

  it("6. buildGmailLink places subject in su and body in body, both encoded", () => {
    const res = buildGmailLink(
      "riya.demo@example.com",
      "Guidance from Campus",
      "Hello Riya,\nI had a question."
    );
    expect(res.url).toContain("https://mail.google.com/mail/?view=cm&fs=1");
    expect(res.url).toContain("to=riya.demo%40example.com");
    expect(res.url).toContain("su=Guidance%20from%20Campus");
    expect(res.url).toContain("body=Hello%20Riya%2C%0AI%20had%20a%20question.");
  });

  it("7. buildGmailLink with null recipient omits to and adds a warning", () => {
    const res = buildGmailLink(null, "Subject line", "Hello there");
    expect(res.url).not.toContain("to=");
    expect(res.warnings.length).toBeGreaterThan(0);
  });

  it("8. buildGmailLink warns when URL exceeds 2,000 characters", () => {
    const longBody = "A".repeat(1980);
    const res = buildGmailLink("riya.demo@example.com", "Long Subject", longBody);
    expect(res.url.length).toBeGreaterThan(2000);
    expect(res.warnings.some((w) => w.includes("2,000"))).toBe(true);
  });

  it("9. buildMailtoLink produces a valid mailto: URL with subject and body", () => {
    const res = buildMailtoLink(
      "riya.demo@example.com",
      "Campus Question",
      "Hi Riya, thanks!"
    );
    expect(res.url).toBe(
      "mailto:riya.demo@example.com?subject=Campus%20Question&body=Hi%20Riya%2C%20thanks!"
    );
  });

  it("10. isValidLinkedInProfileUrl accepts /in/ URLs and rejects evil/javascript/spoofed hosts", () => {
    expect(isValidLinkedInProfileUrl("https://www.linkedin.com/in/riya-sharma/")).toBe(
      true
    );
    expect(isValidLinkedInProfileUrl("https://linkedin.com/in/riya-sharma")).toBe(true);
    expect(isValidLinkedInProfileUrl("https://evil.com/in/x")).toBe(false);
    expect(isValidLinkedInProfileUrl("javascript:alert(1)")).toBe(false);
    expect(isValidLinkedInProfileUrl("http://linkedin.com.evil.com/in/x")).toBe(false);
  });

  it("11. buildLinkedInHandoff returns copy_then_open with copyText equal to message", () => {
    const res = buildLinkedInHandoff(
      "Hi Riya, quick question about frontend roles.",
      "https://www.linkedin.com/in/riya-deshmukh",
      { name: "Riya Deshmukh", company: "Microsoft India" }
    );
    expect(res.mode).toBe("copy_then_open");
    expect(res.copyText).toBe("Hi Riya, quick question about frontend roles.");
    expect(res.url).toBe("https://www.linkedin.com/in/riya-deshmukh");
  });

  it("12. buildLinkedInHandoff with null or invalid URL falls back to people search", () => {
    const res = buildLinkedInHandoff("Hi Riya!", null, {
      name: "Riya Deshmukh",
      company: "Microsoft India",
    });
    expect(res.url).toBe(
      "https://www.linkedin.com/search/results/people/?keywords=Riya%20Deshmukh%20Microsoft%20India"
    );
    expect(res.warnings.length).toBeGreaterThan(0);
  });

  it("13. buildHandoff throws HandoffValidationError on undefined, {{, null, or empty message", () => {
    expect(() =>
      buildHandoff({ channel: "whatsapp", message: "" })
    ).toThrow(HandoffValidationError);
    expect(() =>
      buildHandoff({ channel: "whatsapp", message: "Hi undefined!" })
    ).toThrow(HandoffValidationError);
    expect(() =>
      buildHandoff({ channel: "gmail", message: "Hi {{alumniFirstName}}" })
    ).toThrow(HandoffValidationError);
    expect(() =>
      buildHandoff({ channel: "linkedin", message: "Hello null" })
    ).toThrow(HandoffValidationError);
  });

  it("14. Subject line is stripped from the email body when both are supplied", () => {
    const res = buildGmailLink(
      "riya.demo@example.com",
      "Guidance from campus",
      "Subject: Guidance from campus\n\nHello Riya,\nQuestion here."
    );
    expect(res.url).toContain("su=Guidance%20from%20campus");
    expect(res.url).toContain("body=Hello%20Riya%2C%0AQuestion%20here.");
    expect(res.url).not.toContain("body=Subject");
  });

  it("15. Line endings (CRLF) are normalised before encoding and WhatsApp >1500 warns", () => {
    const wa = buildWhatsAppLink("Line 1\r\nLine 2", null);
    expect(wa.url).toContain("Line%201%0ALine%202");

    const longWa = buildWhatsAppLink("B".repeat(1550), null);
    expect(longWa.warnings.some((w) => w.includes("1,500"))).toBe(true);
  });
});
