import crypto from "node:crypto";
import { DEMO_ALUMNI, toPublicAlumni } from "@/lib/demo-data/alumni";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import type {
  AlumniJoinSubmission,
  AlumniProfile,
  HandoffChannel,
  OutreachEvent,
  OutreachEventOutcome,
  PublicAlumniProfile,
  SavedMatchStatus,
} from "@/lib/types/domain";

export interface ServerMatchTrackingRecord {
  savedMatchId: string;
  studentProfileId: string;
  alumniId: string;
  status: SavedMatchStatus;
  lastChannel: HandoffChannel | null;
  contactedAt: string | null;
  capacityIncremented: boolean;
  updatedAt: string;
}

/**
 * Server-side data access abstraction decoupling Next.js Route Handlers
 * from Demo Mode in-memory seeds vs Supabase persistence.
 */
export interface AlumniRepository {
  sourceName: "local-demo" | "supabase";
  listPublicAlumni(): Promise<PublicAlumniProfile[]>;
  getPublicAlumniById(id: string): Promise<PublicAlumniProfile | null>;
  listAllAlumniForMatching(): Promise<AlumniProfile[]>;
  getAlumnusForMatchingById(id: string): Promise<AlumniProfile | null>;
  /** Server-only method returning private contact fields for handoff construction */
  getPrivateAlumnusById(id: string): Promise<AlumniProfile | null>;
}

const pendingJoinSubmissions: AlumniJoinSubmission[] = [];
const alumniRequestIncrements = new Map<string, number>();
const outreachEvents: OutreachEvent[] = [];
const matchTrackingStore = new Map<string, ServerMatchTrackingRecord>();

function withDynamicRequests(alumnus: AlumniProfile): AlumniProfile {
  const added = alumniRequestIncrements.get(alumnus.id) ?? 0;
  if (added === 0) return alumnus;
  return {
    ...alumnus,
    currentRequests: alumnus.currentRequests + added,
  };
}

export class LocalAlumniRepository implements AlumniRepository {
  sourceName = "local-demo" as const;

  async listPublicAlumni(): Promise<PublicAlumniProfile[]> {
    return DEMO_ALUMNI.filter(
      (item) => item.isOptedIn && item.isVerified && item.visibility === "visible"
    )
      .map(withDynamicRequests)
      .map(toPublicAlumni);
  }

  async getPublicAlumniById(id: string): Promise<PublicAlumniProfile | null> {
    const found = DEMO_ALUMNI.find(
      (item) => item.id === id && item.visibility === "visible" && item.isVerified
    );
    return found ? toPublicAlumni(withDynamicRequests(found)) : null;
  }

  async listAllAlumniForMatching(): Promise<AlumniProfile[]> {
    return DEMO_ALUMNI.map(withDynamicRequests);
  }

  async getAlumnusForMatchingById(id: string): Promise<AlumniProfile | null> {
    const found = DEMO_ALUMNI.find(
      (item) =>
        item.id === id &&
        item.isOptedIn &&
        item.isVerified &&
        item.visibility === "visible"
    );
    return found ? withDynamicRequests(found) : null;
  }

  async getPrivateAlumnusById(id: string): Promise<AlumniProfile | null> {
    const found = DEMO_ALUMNI.find(
      (item) =>
        item.id === id &&
        item.isOptedIn &&
        item.isVerified &&
        item.visibility === "visible"
    );
    return found ? withDynamicRequests(found) : null;
  }
}

/**
 * Records a pending alumni opt-in submission in server memory (Demo Mode)
 * without returning private contact fields to public clients.
 */
export function recordPendingAlumniJoin(
  submission: AlumniJoinSubmission
): AlumniJoinSubmission {
  pendingJoinSubmissions.unshift(submission);
  return submission;
}

/**
 * Records an outreach handoff attempt or state transition event on the server.
 */
export function recordOutreachEvent(input: {
  studentProfileId: string;
  alumniProfileId: string;
  savedMatchId?: string | null;
  channel: HandoffChannel;
  outcome: OutreachEventOutcome;
}): OutreachEvent {
  const event: OutreachEvent = {
    id: `evt-${crypto.randomUUID().slice(0, 8)}`,
    studentProfileId: input.studentProfileId,
    alumniProfileId: input.alumniProfileId,
    savedMatchId: input.savedMatchId ?? null,
    channel: input.channel,
    outcome: input.outcome,
    createdAt: new Date().toISOString(),
  };
  outreachEvents.unshift(event);
  return event;
}

export function listOutreachEvents(): OutreachEvent[] {
  return outreachEvents;
}

/**
 * Updates server-side tracking state for a student-alumnus pair and increments
 * the alumnus's used capacity atomically once per first confirmed `contacted` status.
 */
export function updateServerMatchTracking(input: {
  studentProfileId: string;
  alumniId: string;
  savedMatchId?: string;
  status: SavedMatchStatus;
  channel?: HandoffChannel | null;
}): { record: ServerMatchTrackingRecord; incrementedCapacity: boolean } {
  const key = `${input.studentProfileId}::${input.alumniId}`;
  const existing = matchTrackingStore.get(key);
  const now = new Date().toISOString();

  let incrementedCapacity = false;
  let contactedAt = existing?.contactedAt ?? null;
  let capacityIncremented = existing?.capacityIncremented ?? false;

  if (input.status === "contacted") {
    if (!contactedAt) {
      contactedAt = now;
    }
    if (!capacityIncremented) {
      capacityIncremented = true;
      incrementedCapacity = true;
      alumniRequestIncrements.set(
        input.alumniId,
        (alumniRequestIncrements.get(input.alumniId) ?? 0) + 1
      );
    }
  }

  const record: ServerMatchTrackingRecord = {
    savedMatchId:
      input.savedMatchId || existing?.savedMatchId || `saved-${input.alumniId}`,
    studentProfileId: input.studentProfileId,
    alumniId: input.alumniId,
    status: input.status,
    lastChannel: input.channel ?? existing?.lastChannel ?? null,
    contactedAt,
    capacityIncremented,
    updatedAt: now,
  };

  matchTrackingStore.set(key, record);
  return { record, incrementedCapacity };
}

export function resetServerOutreachStateForTests(): void {
  alumniRequestIncrements.clear();
  outreachEvents.length = 0;
  matchTrackingStore.clear();
}

/**
 * Resolves the active `AlumniRepository` implementation for the current runtime.
 */
export function getAlumniRepository(): AlumniRepository {
  void isSupabaseConfigured();
  return new LocalAlumniRepository();
}
