import type { ScoreBreakdown, ScoreWeights } from "@/lib/types/domain";

const COMPONENTS: Array<{
  key: keyof ScoreBreakdown;
  label: string;
}> = [
  { key: "company", label: "Target company" },
  { key: "role", label: "Role relevance" },
  { key: "skills", label: "Skill overlap" },
  { key: "location", label: "City / remote" },
  { key: "affinity", label: "Affinity & help topic" },
];

export function ScoreBreakdownPanel({
  breakdown,
  weights,
  compact = false,
}: {
  breakdown: ScoreBreakdown;
  weights: ScoreWeights;
  compact?: boolean;
}) {
  return (
    <div className={compact ? "space-y-2" : "space-y-3"}>
      {COMPONENTS.map(({ key, label }) => {
        const value = breakdown[key];
        const max = Math.max(1, weights[key]);
        const pct = Math.min(100, Math.round((value / max) * 100));

        return (
          <div key={key} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#475569]">{label}</span>
              <span className="font-semibold text-[#111827]">
                {value} / {weights[key]}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#2563EB] transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
