import type { HoveredMarkerInfo } from "../types";
import { THREAT_COLORS } from "../constants";

interface GlobeTooltipProps {
  marker: HoveredMarkerInfo;
}

/**
 * Tooltip overlay that displays information about the hovered marker.
 * Positioned absolutely relative to the globe container.
 */
export function GlobeTooltip({ marker }: GlobeTooltipProps) {
  return (
    <div
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-slate-700 bg-slate-900/95 px-3 py-2 text-xs shadow-lg backdrop-blur-sm"
      style={{ left: marker.x, top: marker.y - 10 }}
    >
      {marker.isDestination && (
        <p className="mb-1 font-semibold text-sky-300">Destino</p>
      )}
      {marker.label && (
        <p className="font-semibold text-slate-100">{marker.label}</p>
      )}
      {marker.threatLevel && (
        <div className="mt-1 flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: THREAT_COLORS[marker.threatLevel] }}
          />
          <span style={{ color: THREAT_COLORS[marker.threatLevel] }}>
            {marker.threatLevel === "critical"
              ? "Crítico"
              : marker.threatLevel === "high"
              ? "Alto"
              : marker.threatLevel === "medium"
              ? "Médio"
              : "Baixo"}
          </span>
        </div>
      )}
      {marker.attackCount !== undefined && (
        <p className="mt-1 text-slate-400">
          {marker.attackCount} ataque{marker.attackCount !== 1 ? "s" : ""}
        </p>
      )}
    </div>
  );
}
