"use client";

import { useSyncExternalStore } from "react";
import {
  STORAGE_UPDATED_EVENT,
  listAlumniJoinSubmissions,
  listMatchFeedback,
  listSavedMatches,
  loadStudentPreferences,
} from "@/lib/data/browser-store";
import type {
  AlumniJoinSubmission,
  MatchFeedback,
  SavedMatch,
  StudentPreferences,
} from "@/lib/types/domain";

const noopSubscribe = () => () => {};

export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}

function subscribeStorage(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(STORAGE_UPDATED_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(STORAGE_UPDATED_EVENT, handler);
  };
}

let cachedPrefsRaw: string | null | undefined = undefined;
let cachedPrefsVal: StudentPreferences | null = null;

export function useStoredStudentPreferences(): StudentPreferences | null {
  return useSyncExternalStore(
    subscribeStorage,
    () => {
      if (typeof window === "undefined") return null;
      const raw = window.localStorage.getItem("alumnibridge.student_preferences.v1");
      if (raw !== cachedPrefsRaw) {
        cachedPrefsRaw = raw;
        cachedPrefsVal = loadStudentPreferences();
      }
      return cachedPrefsVal;
    },
    () => null
  );
}

let cachedSavedRaw: string | null | undefined = undefined;
let cachedSavedVal: SavedMatch[] = [];
const EMPTY_SAVED: SavedMatch[] = [];

export function useSavedMatches(): SavedMatch[] {
  return useSyncExternalStore(
    subscribeStorage,
    () => {
      if (typeof window === "undefined") return EMPTY_SAVED;
      const raw = window.localStorage.getItem("alumnibridge.saved_matches.v1");
      if (raw !== cachedSavedRaw) {
        cachedSavedRaw = raw;
        cachedSavedVal = listSavedMatches();
      }
      return cachedSavedVal;
    },
    () => EMPTY_SAVED
  );
}

let cachedFeedbackRaw: string | null | undefined = undefined;
let cachedFeedbackVal: MatchFeedback[] = [];
const EMPTY_FEEDBACK: MatchFeedback[] = [];

export function useMatchFeedback(): MatchFeedback[] {
  return useSyncExternalStore(
    subscribeStorage,
    () => {
      if (typeof window === "undefined") return EMPTY_FEEDBACK;
      const raw = window.localStorage.getItem("alumnibridge.match_feedback.v1");
      if (raw !== cachedFeedbackRaw) {
        cachedFeedbackRaw = raw;
        cachedFeedbackVal = listMatchFeedback();
      }
      return cachedFeedbackVal;
    },
    () => EMPTY_FEEDBACK
  );
}

let cachedAlumniRaw: string | null | undefined = undefined;
let cachedAlumniVal: AlumniJoinSubmission[] = [];
const EMPTY_ALUMNI: AlumniJoinSubmission[] = [];

export function useAlumniJoinSubmissions(): AlumniJoinSubmission[] {
  return useSyncExternalStore(
    subscribeStorage,
    () => {
      if (typeof window === "undefined") return EMPTY_ALUMNI;
      const raw = window.localStorage.getItem("alumnibridge.alumni_join.v1");
      if (raw !== cachedAlumniRaw) {
        cachedAlumniRaw = raw;
        cachedAlumniVal = listAlumniJoinSubmissions();
      }
      return cachedAlumniVal;
    },
    () => EMPTY_ALUMNI
  );
}
