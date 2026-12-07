"use client";

import { DEMO_STUDENT_PREFERENCES } from "@/lib/demo-data/student";
import type {
  AlumniJoinSubmission,
  HandoffChannel,
  MatchFeedback,
  OutreachChannel,
  OutreachTone,
  SavedMatch,
  SavedMatchStatus,
  ScoreBreakdown,
  StudentPreferences,
} from "@/lib/types/domain";

const KEYS = {
  preferences: "alumnibridge.student_preferences.v1",
  savedMatches: "alumnibridge.saved_matches.v1",
  feedback: "alumnibridge.match_feedback.v1",
  alumniJoin: "alumnibridge.alumni_join.v1",
} as const;

export const STORAGE_UPDATED_EVENT = "alumnibridge-storage-updated";

function notifyStorageUpdate() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(STORAGE_UPDATED_EVENT));
  }
}

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    notifyStorageUpdate();
    return true;
  } catch {
    return false;
  }
}

export function loadStudentPreferences(): StudentPreferences | null {
  return safeReadJson<StudentPreferences | null>(KEYS.preferences, null);
}

export function saveStudentPreferences(prefs: StudentPreferences): boolean {
  return safeWriteJson(KEYS.preferences, {
    ...prefs,
    updatedAt: new Date().toISOString(),
  });
}

export function loadDemoStudentPreferences(): StudentPreferences {
  const demoCopy: StudentPreferences = {
    ...DEMO_STUDENT_PREFERENCES,
    skills: [...DEMO_STUDENT_PREFERENCES.skills],
    targetCompanies: [...DEMO_STUDENT_PREFERENCES.targetCompanies],
    targetRoles: [...DEMO_STUDENT_PREFERENCES.targetRoles],
    preferredCities: [...DEMO_STUDENT_PREFERENCES.preferredCities],
    updatedAt: new Date().toISOString(),
  };
  saveStudentPreferences(demoCopy);
  return demoCopy;
}

export function listSavedMatches(): SavedMatch[] {
  return safeReadJson<SavedMatch[]>(KEYS.savedMatches, []);
}

export function getSavedMatchByAlumniId(alumniId: string): SavedMatch | null {
  const all = listSavedMatches();
  return all.find((item) => item.alumniId === alumniId) ?? null;
}

export function upsertSavedMatch(input: {
  alumniId: string;
  alumniName: string;
  alumniCompany: string;
  alumniRole: string;
  alumniCity: string;
  score: number;
  breakdown: ScoreBreakdown;
  reasons: string[];
  sharedSkills: string[];
  status: SavedMatchStatus;
  lastChannel?: HandoffChannel | null;
  contactedAt?: string | null;
  draftContent?: string;
  draftChannel?: OutreachChannel;
  draftTone?: OutreachTone;
}): SavedMatch {
  const now = new Date().toISOString();
  const existingList = listSavedMatches();
  const idx = existingList.findIndex((item) => item.alumniId === input.alumniId);

  if (idx >= 0) {
    const existing = existingList[idx];
    const resolvedContactedAt =
      input.contactedAt ??
      existing.contactedAt ??
      (input.status === "contacted" ? now : null);
    const updated: SavedMatch = {
      ...existing,
      ...input,
      lastChannel:
        input.lastChannel !== undefined ? input.lastChannel : existing.lastChannel,
      contactedAt: resolvedContactedAt,
      draftContent: input.draftContent ?? existing.draftContent,
      draftChannel: input.draftChannel ?? existing.draftChannel,
      draftTone: input.draftTone ?? existing.draftTone,
      updatedAt: now,
    };
    const next = [...existingList];
    next[idx] = updated;
    safeWriteJson(KEYS.savedMatches, next);
    return updated;
  }

  const created: SavedMatch = {
    id: `saved-${input.alumniId}`,
    studentProfileId: "demo-student",
    ...input,
    lastChannel: input.lastChannel ?? null,
    contactedAt:
      input.contactedAt ?? (input.status === "contacted" ? now : null),
    createdAt: now,
    updatedAt: now,
  };
  safeWriteJson(KEYS.savedMatches, [created, ...existingList]);
  return created;
}

export function updateSavedMatchStatus(
  alumniId: string,
  status: SavedMatchStatus,
  lastChannel?: HandoffChannel | null
): SavedMatch | null {
  const existingList = listSavedMatches();
  const idx = existingList.findIndex((item) => item.alumniId === alumniId);
  if (idx < 0) return null;

  const existing = existingList[idx];
  const now = new Date().toISOString();
  const updated: SavedMatch = {
    ...existing,
    status,
    lastChannel: lastChannel !== undefined ? lastChannel : existing.lastChannel,
    contactedAt:
      status === "contacted" && !existing.contactedAt
        ? now
        : existing.contactedAt ?? null,
    updatedAt: now,
  };
  const next = [...existingList];
  next[idx] = updated;
  safeWriteJson(KEYS.savedMatches, next);
  return updated;
}

export function removeSavedMatch(alumniId: string): void {
  const existingList = listSavedMatches();
  safeWriteJson(
    KEYS.savedMatches,
    existingList.filter((item) => item.alumniId !== alumniId)
  );
}

export function listMatchFeedback(): MatchFeedback[] {
  return safeReadJson<MatchFeedback[]>(KEYS.feedback, []);
}

export function saveMatchFeedback(
  alumniId: string,
  isRelevant: boolean,
  reason?: string
): MatchFeedback {
  const list = listMatchFeedback().filter((f) => f.alumniId !== alumniId);
  const entry: MatchFeedback = {
    id: `feedback-${alumniId}`,
    studentProfileId: "demo-student",
    alumniId,
    isRelevant,
    reason,
    createdAt: new Date().toISOString(),
  };
  safeWriteJson(KEYS.feedback, [entry, ...list]);
  return entry;
}

export function listAlumniJoinSubmissions(): AlumniJoinSubmission[] {
  return safeReadJson<AlumniJoinSubmission[]>(KEYS.alumniJoin, []);
}

export function saveAlumniJoinSubmission(
  submission: AlumniJoinSubmission
): boolean {
  const list = listAlumniJoinSubmissions();
  return safeWriteJson(KEYS.alumniJoin, [submission, ...list]);
}
