import type { ThreatLevel } from "../types";
import { THREAT_COLORS } from "../constants";

/**
 * Legend that displays threat level colors for the live-attack mode.
 * Positioned absolutely in the bottom-right corner of the globe container.
 */
export function GlobeLegend() {
  const levels: Array<{ level: ThreatLevel; label: string }> = [
    { level: "critical", label: "Crítico" },
    { level: "high", label: "Alto" },
    { level: "medium", label: "Médio" },
    { level: "low", label: "Baixo" },
  ];

  return (
    <div className="absolute bottom-4 right-4 rounded-lg border border-slate-700 bg-slate-900/90 p-3 backdrop-blur-sm">
      <p className="mb-2 text-xs font-semibold text-slate-300">Origem dos Ataques</p>
      <div className="flex flex-col gap-1.5">
        {levels.map(({ level, label }) => (
          <div key={level} className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{
                backgroundColor: THREAT_COLORS[level],
                boxShadow: `0 0 5px 1px ${THREAT_COLORS[level]}`,
              }}
            />
            <span className="text-xs text-slate-400">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
