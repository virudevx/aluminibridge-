import { Badge } from "@/components/ui/Badge";
import type { SharedGraphPath } from "@/lib/types/domain";

interface SharedContextGraphProps {
  studentName: string;
  studentContext: string;
  alumniName: string;
  alumniContext: string;
  paths: SharedGraphPath[];
}

export function SharedContextGraph({
  studentName,
  studentContext,
  alumniName,
  alumniContext,
  paths,
}: SharedContextGraphProps) {
  const visiblePaths = paths.slice(0, 5);
  const svgHeight = Math.max(240, visiblePaths.length * 64 + 36);
  const centerY = svgHeight / 2;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#0F172A]">
            Shared-Context Warm-Intro Graph
          </h3>
          <p className="text-xs text-[#475569]">
            Shows verified shared career context—not an implied personal mutual acquaintance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge tone="teal">Solid thick line = Strongest shared path</Badge>
          <Badge tone="neutral">Dashed line = Supporting context</Badge>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50/70 p-3">
        <svg
          viewBox={`0 0 720 ${svgHeight}`}
          role="img"
          aria-label={`Shared context graph connecting ${studentName} and ${alumniName} across ${visiblePaths.length} shared paths`}
          className="h-auto min-w-[540px] w-full"
        >
          {/* Connection lines */}
          {visiblePaths.map((path, index) => {
            const spacing = svgHeight / (visiblePaths.length + 1);
            const nodeY = spacing * (index + 1);
            const strokeColor = path.isStrongest ? "#0D9488" : "#64748B";
            const strokeWidth = path.isStrongest ? 3.2 : 1.8;
            const dash = path.isStrongest ? undefined : "5 4";

            return (
              <g key={path.id}>
                <path
                  d={`M 164 ${centerY} C 225 ${centerY}, 225 ${nodeY}, 270 ${nodeY}`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeDasharray={dash}
                />
                <path
                  d={`M 450 ${nodeY} C 495 ${nodeY}, 495 ${centerY}, 556 ${centerY}`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeDasharray={dash}
                />
              </g>
            );
          })}

          {/* Student Node */}
          <g transform={`translate(16, ${centerY - 40})`}>
            <rect
              width="148"
              height="80"
              rx="12"
              fill="#0F172A"
              stroke="#1E293B"
              strokeWidth="1.5"
            />
            <text
              x="74"
              y="24"
              textAnchor="middle"
              fill="#94A3B8"
              fontSize="10"
              fontWeight="600"
            >
              STUDENT
            </text>
            <text
              x="74"
              y="44"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="12.5"
              fontWeight="700"
            >
              {studentName.length > 18
                ? `${studentName.slice(0, 17)}…`
                : studentName}
            </text>
            <text
              x="74"
              y="62"
              textAnchor="middle"
              fill="#CBD5E1"
              fontSize="10"
            >
              {studentContext.length > 22
                ? `${studentContext.slice(0, 21)}…`
                : studentContext}
            </text>
          </g>

          {/* Shared Context Middle Nodes */}
          {visiblePaths.map((path, index) => {
            const spacing = svgHeight / (visiblePaths.length + 1);
            const nodeY = spacing * (index + 1);
            const boxY = nodeY - 22;

            return (
              <g key={path.id} transform={`translate(270, ${boxY})`}>
                <rect
                  width="180"
                  height="44"
                  rx="10"
                  fill={path.isStrongest ? "#F0FDFA" : "#FFFFFF"}
                  stroke={path.isStrongest ? "#0D9488" : "#CBD5E1"}
                  strokeWidth={path.isStrongest ? "2" : "1.2"}
                />
                <text
                  x="90"
                  y="17"
                  textAnchor="middle"
                  fill={path.isStrongest ? "#0F766E" : "#475569"}
                  fontSize="9.5"
                  fontWeight="700"
                >
                  {path.category.toUpperCase()}
                  {path.isStrongest ? " ★" : ""}
                </text>
                <text
                  x="90"
                  y="33"
                  textAnchor="middle"
                  fill="#111827"
                  fontSize="11.5"
                  fontWeight="600"
                >
                  {path.label.length > 24
                    ? `${path.label.slice(0, 23)}…`
                    : path.label}
                </text>
              </g>
            );
          })}

          {/* Alumni Node */}
          <g transform={`translate(556, ${centerY - 40})`}>
            <rect
              width="148"
              height="80"
              rx="12"
              fill="#2563EB"
              stroke="#1D4ED8"
              strokeWidth="1.5"
            />
            <text
              x="74"
              y="24"
              textAnchor="middle"
              fill="#DBEAFE"
              fontSize="10"
              fontWeight="600"
            >
              ALUMNUS
            </text>
            <text
              x="74"
              y="44"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="12.5"
              fontWeight="700"
            >
              {alumniName.length > 18
                ? `${alumniName.slice(0, 17)}…`
                : alumniName}
            </text>
            <text
              x="74"
              y="62"
              textAnchor="middle"
              fill="#EFF6FF"
              fontSize="10"
            >
              {alumniContext.length > 22
                ? `${alumniContext.slice(0, 21)}…`
                : alumniContext}
            </text>
          </g>
        </svg>
      </div>

      {/* Accessible text explanation of every path */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#0F172A]">
          Text explanation of shared paths:
        </p>
        <ul
          aria-label="Shared-context connection paths"
          className="grid gap-2 sm:grid-cols-2"
        >
          {visiblePaths.map((path) => (
            <li
              key={path.id}
              className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            >
              <div>
                <p className="font-semibold text-[#111827]">
                  {studentName} → {path.label} → {alumniName}
                </p>
                <p className="text-[#475569]">{path.detail}</p>
              </div>
              {path.isStrongest ? (
                <Badge tone="teal" className="shrink-0">
                  Strongest
                </Badge>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
