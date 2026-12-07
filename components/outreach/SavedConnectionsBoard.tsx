"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Check,
  ExternalLink,
  Mail,
  MessageCircle,
  MessageSquareText,
  Trash2,
} from "lucide-react";
import { removeSavedMatch, updateSavedMatchStatus } from "@/lib/data/browser-store";
import { useIsHydrated, useSavedMatches } from "@/lib/data/use-browser-store";
import {
  SAVED_STATUS_LABELS,
  type HandoffChannel,
  type SavedMatch,
  type SavedMatchStatus,
} from "@/lib/types/domain";
import { formatRelativeDate } from "@/lib/utils";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button, buttonLinkClass } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SelectInput } from "@/components/ui/Field";
import { LoadingState } from "@/components/ui/LoadingState";
import { Toast } from "@/components/ui/Toast";

const STATUS_TONE: Record<SavedMatchStatus, BadgeTone> = {
  saved: "neutral",
  draft_prepared: "blue",
  opened_in_channel: "warning",
  contacted: "teal",
  replied: "success",
  follow_up_needed: "warning",
  closed: "neutral",
};

const ALL_STATUSES: SavedMatchStatus[] = [
  "saved",
  "draft_prepared",
  "opened_in_channel",
  "contacted",
  "replied",
  "follow_up_needed",
  "closed",
];

export function SavedConnectionsBoard() {
  const isHydrated = useIsHydrated();
  if (!isHydrated) {
    return <LoadingState label="Loading saved connections..." cards={2} />;
  }
  return <SavedConnectionsBoardInner />;
}

const ONE_HOUR_MS = 60 * 60 * 1000;

function ChannelIcon({ channel }: { channel?: HandoffChannel | null }) {
  if (channel === "whatsapp") {
    return <MessageCircle className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />;
  }
  if (channel === "gmail" || channel === "mailto") {
    return <Mail className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />;
  }
  if (channel === "linkedin") {
    return <ExternalLink className="h-3.5 w-3.5 text-[#0F172A]" aria-hidden="true" />;
  }
  return null;
}

const SAVED_PAGE_SIZE = 10;

function SavedConnectionsBoardInner() {
  const savedMatches = useSavedMatches();
  const [nowMs] = useState(() => Date.now());
  const [statusFilter, setStatusFilter] = useState<SavedMatchStatus | "all">("all");
  const [visibleCount, setVisibleCount] = useState(SAVED_PAGE_SIZE);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const needsConfirmSent = (item: SavedMatch): boolean => {
    if (item.status !== "opened_in_channel") return false;
    const updatedMs = new Date(item.updatedAt).getTime();
    if (Number.isNaN(updatedMs)) return false;
    return nowMs - updatedMs > ONE_HOUR_MS;
  };

  const counts = useMemo(() => {
    const contacted = savedMatches.filter((m) => m.status === "contacted").length;
    const replied = savedMatches.filter((m) => m.status === "replied").length;
    const drafts = savedMatches.filter((m) => m.status === "draft_prepared").length;
    return {
      total: savedMatches.length,
      drafts,
      contacted,
      replied,
    };
  }, [savedMatches]);

  const filtered = useMemo(() => {
    if (statusFilter === "all") return savedMatches;
    return savedMatches.filter((item) => item.status === statusFilter);
  }, [savedMatches, statusFilter]);

  const visibleConnections = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );

  const handleStatusChange = async (item: SavedMatch, nextStatus: SavedMatchStatus) => {
    updateSavedMatchStatus(item.alumniId, nextStatus);
    try {
      await fetch("/api/interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentProfileId: item.studentProfileId || "demo-student",
          alumniId: item.alumniId,
          score: item.score,
          status: nextStatus,
          ...(item.lastChannel ? { channel: item.lastChannel } : {}),
        }),
      });
    } catch {
      // Browser store already updated
    }
    setToastMessage(
      `Updated ${item.alumniName} status to "${SAVED_STATUS_LABELS[nextStatus]}".`
    );
  };

  const handleRemove = (item: SavedMatch) => {
    removeSavedMatch(item.alumniId);
    setToastMessage(`Removed ${item.alumniName} from saved connections.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Saved Connections &amp; Outreach Tracker
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Track who you have shortlisted, drafted outreach for, contacted, and heard
            back from.
          </p>
        </div>
        <Link href="/matches" className={buttonLinkClass("primary", "sm")}>
          Browse Matches
        </Link>
      </div>

      {/* Summary Counts */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#475569]">Total Saved</p>
            <p className="mt-1 text-2xl font-bold text-[#0F172A]">{counts.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#475569]">Draft Prepared</p>
            <p className="mt-1 text-2xl font-bold text-[#1D4ED8]">{counts.drafts}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#475569]">Contacted</p>
            <p className="mt-1 text-2xl font-bold text-[#0F766E]">{counts.contacted}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#475569]">Replied</p>
            <p className="mt-1 text-2xl font-bold text-[#15803D]">{counts.replied}</p>
          </CardContent>
        </Card>
      </div>

      {savedMatches.length === 0 ? (
        <EmptyState
          title="No saved connections yet"
          description="Save an alumni match from your ranked recommendations or compose an outreach draft to start tracking conversations here."
          icon={<Bookmark className="h-6 w-6" aria-hidden="true" />}
          action={
            <>
              <Link href="/matches" className={buttonLinkClass("primary")}>
                View Ranked Matches
              </Link>
              <Link href="/onboarding?demo=1" className={buttonLinkClass("outline")}>
                Load Demo Profile
              </Link>
            </>
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#475569]">
              Showing {filtered.length} of {savedMatches.length} connections
            </p>
            <div className="w-full sm:w-64">
              <label htmlFor="saved-status-filter" className="sr-only">
                Filter by outreach status
              </label>
              <SelectInput
                id="saved-status-filter"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as SavedMatchStatus | "all");
                  setVisibleCount(SAVED_PAGE_SIZE);
                }}
              >
                <option value="all">All statuses</option>
                {ALL_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {SAVED_STATUS_LABELS[status]}
                  </option>
                ))}
              </SelectInput>
            </div>
          </div>

          {/* Desktop Table */}
          <Card className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-[#475569]">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Alumnus
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Company &amp; Role
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Match Score
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Last Updated
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Next Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleConnections.map((item) => (
                    <tr key={item.alumniId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-medium text-[#111827]">
                        <Link
                          href={`/matches/${item.alumniId}`}
                          className="hover:text-[#2563EB] hover:underline"
                        >
                          {item.alumniName}
                        </Link>
                        <p className="text-xs font-normal text-[#475569]">
                          {item.alumniCity}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-[#111827]">
                        <p className="font-medium">{item.alumniCompany}</p>
                        <p className="text-xs text-[#475569]">{item.alumniRole}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone="teal">{item.score} / 100</Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <label htmlFor={`status-${item.alumniId}`} className="sr-only">
                            Status for {item.alumniName}
                          </label>
                          <SelectInput
                            id={`status-${item.alumniId}`}
                            value={item.status}
                            onChange={(e) =>
                              handleStatusChange(item, e.target.value as SavedMatchStatus)
                            }
                            className="min-h-[38px] w-44 py-1 text-xs"
                          >
                            {ALL_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {SAVED_STATUS_LABELS[status]}
                              </option>
                            ))}
                          </SelectInput>
                          {item.status === "opened_in_channel" && item.lastChannel ? (
                            <span
                              title={`Opened via ${item.lastChannel}`}
                              className="inline-flex items-center"
                            >
                              <ChannelIcon channel={item.lastChannel} />
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#475569]">
                        {formatRelativeDate(item.updatedAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          {needsConfirmSent(item) ? (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleStatusChange(item, "contacted")}
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Confirm you sent it
                            </Button>
                          ) : null}
                          <Link
                            href={`/outreach/${item.alumniId}`}
                            className={buttonLinkClass("outline", "sm")}
                          >
                            <MessageSquareText
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Outreach
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Remove ${item.alumniName}`}
                            onClick={() => handleRemove(item)}
                          >
                            <Trash2
                              className="h-4 w-4 text-[#B91C1C]"
                              aria-hidden="true"
                            />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile Stacked Cards */}
          <div className="space-y-3 md:hidden">
            {visibleConnections.map((item) => (
              <Card key={item.alumniId}>
                <CardContent className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/matches/${item.alumniId}`}
                        className="text-base font-semibold text-[#111827] hover:underline"
                      >
                        {item.alumniName}
                      </Link>
                      <p className="text-xs text-[#475569]">
                        {item.alumniRole} · {item.alumniCompany} · {item.alumniCity}
                      </p>
                    </div>
                    <Badge tone="teal">{item.score} / 100</Badge>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs text-[#475569]">
                    <Badge tone={STATUS_TONE[item.status]}>
                      {item.status === "opened_in_channel" && item.lastChannel ? (
                        <ChannelIcon channel={item.lastChannel} />
                      ) : null}
                      {SAVED_STATUS_LABELS[item.status]}
                    </Badge>
                    <span>Updated {formatRelativeDate(item.updatedAt)}</span>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor={`mobile-status-${item.alumniId}`}
                      className="block text-xs font-medium text-[#475569]"
                    >
                      Update status
                    </label>
                    <SelectInput
                      id={`mobile-status-${item.alumniId}`}
                      value={item.status}
                      onChange={(e) =>
                        handleStatusChange(item, e.target.value as SavedMatchStatus)
                      }
                    >
                      {ALL_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {SAVED_STATUS_LABELS[status]}
                        </option>
                      ))}
                    </SelectInput>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {needsConfirmSent(item) ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleStatusChange(item, "contacted")}
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Confirm you sent it
                      </Button>
                    ) : null}
                    <Link
                      href={`/outreach/${item.alumniId}`}
                      className={buttonLinkClass("primary", "sm")}
                    >
                      <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                      Open Outreach
                    </Link>
                    <Link
                      href={`/matches/${item.alumniId}`}
                      className={buttonLinkClass("outline", "sm")}
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      View Graph
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemove(item)}
                      aria-label={`Remove ${item.alumniName}`}
                    >
                      <Trash2 className="h-4 w-4 text-[#B91C1C]" aria-hidden="true" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filtered.length > visibleConnections.length ? (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setVisibleCount((prev) => prev + SAVED_PAGE_SIZE)}
              >
                Show more connections ({filtered.length - visibleConnections.length}{" "}
                remaining)
              </Button>
            </div>
          ) : null}
        </>
      )}

      <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
    </div>
  );
}
