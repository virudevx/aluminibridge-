/**
 * In-memory outreach handoff rate limiter (per student/hour and per student-alumnus/day).
 * Note: For multi-instance production deployments, replace with a shared Redis/Supabase store.
 */
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const HANDOFF_RATE_LIMITS = {
  maxPerStudentPerHour: 10,
  maxPerStudentAlumniPerDay: 3,
} as const;

const hourlyBuckets = new Map<string, number[]>();
const dailyPairBuckets = new Map<string, number[]>();

function pruneWindow(timestamps: number[], windowMs: number, now: number): number[] {
  const cutoff = now - windowMs;
  return timestamps.filter((ts) => ts > cutoff);
}

export function checkAndConsumeHandoffRateLimit(
  studentId: string,
  alumniId: string,
  now = Date.now()
): { allowed: boolean; reason?: "hourly" | "daily_pair" } {
  const cleanStudent = studentId.trim() || "demo-student";
  const pairKey = `${cleanStudent}::${alumniId.trim()}`;

  const recentHour = pruneWindow(
    hourlyBuckets.get(cleanStudent) ?? [],
    HOUR_MS,
    now
  );
  if (recentHour.length >= HANDOFF_RATE_LIMITS.maxPerStudentPerHour) {
    hourlyBuckets.set(cleanStudent, recentHour);
    return { allowed: false, reason: "hourly" };
  }

  const recentPairDay = pruneWindow(
    dailyPairBuckets.get(pairKey) ?? [],
    DAY_MS,
    now
  );
  if (recentPairDay.length >= HANDOFF_RATE_LIMITS.maxPerStudentAlumniPerDay) {
    dailyPairBuckets.set(pairKey, recentPairDay);
    return { allowed: false, reason: "daily_pair" };
  }

  recentHour.push(now);
  recentPairDay.push(now);
  hourlyBuckets.set(cleanStudent, recentHour);
  dailyPairBuckets.set(pairKey, recentPairDay);

  return { allowed: true };
}

export function resetHandoffRateLimitsForTests(): void {
  hourlyBuckets.clear();
  dailyPairBuckets.clear();
}
