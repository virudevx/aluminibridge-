import type { Metadata } from "next";
import { DemoNotice } from "@/components/layout/DemoNotice";
import { PageShell } from "@/components/layout/PageShell";
import { AlumniJoinForm } from "@/components/alumni/AlumniJoinForm";

export const metadata: Metadata = {
  title: "Join as Alumni",
  description:
    "Opt in to mentor campus students with explicit visibility consent and monthly capacity limits.",
};

export default function AlumniJoinPage() {
  return (
    <PageShell className="space-y-6">
      <DemoNotice />
      <AlumniJoinForm />
    </PageShell>
  );
}
