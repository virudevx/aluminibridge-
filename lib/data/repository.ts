import { DEMO_ALUMNI, toPublicAlumni } from "@/lib/demo-data/alumni";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import type {
  AlumniJoinSubmission,
  AlumniProfile,
  PublicAlumniProfile,
} from "@/lib/types/domain";

export interface AlumniRepository {
  sourceName: "local-demo" | "supabase";
  listPublicAlumni(): Promise<PublicAlumniProfile[]>;
  getPublicAlumniById(id: string): Promise<PublicAlumniProfile | null>;
  listAllAlumniForMatching(): Promise<AlumniProfile[]>;
  getAlumnusForMatchingById(id: string): Promise<AlumniProfile | null>;
}

const pendingJoinSubmissions: AlumniJoinSubmission[] = [];

export class LocalAlumniRepository implements AlumniRepository {
  sourceName = "local-demo" as const;

  async listPublicAlumni(): Promise<PublicAlumniProfile[]> {
    return DEMO_ALUMNI.filter(
      (item) =>
        item.isOptedIn &&
        item.isVerified &&
        item.visibility === "visible"
    ).map(toPublicAlumni);
  }

  async getPublicAlumniById(id: string): Promise<PublicAlumniProfile | null> {
    const found = DEMO_ALUMNI.find(
      (item) => item.id === id && item.visibility === "visible" && item.isVerified
    );
    return found ? toPublicAlumni(found) : null;
  }

  async listAllAlumniForMatching(): Promise<AlumniProfile[]> {
    return DEMO_ALUMNI;
  }

  async getAlumnusForMatchingById(id: string): Promise<AlumniProfile | null> {
    return (
      DEMO_ALUMNI.find(
        (item) =>
          item.id === id &&
          item.isOptedIn &&
          item.isVerified &&
          item.visibility === "visible"
      ) ?? null
    );
  }
}

export function recordPendingAlumniJoin(
  submission: AlumniJoinSubmission
): AlumniJoinSubmission {
  pendingJoinSubmissions.unshift(submission);
  return submission;
}

export function getAlumniRepository(): AlumniRepository {
  // Supabase client adapter can swap in behind this interface without modifying matching or UI.
  // Until live Supabase tables are explicitly active, Demo Mode uses the deterministic TypeScript seed.
  void isSupabaseConfigured();
  return new LocalAlumniRepository();
}
