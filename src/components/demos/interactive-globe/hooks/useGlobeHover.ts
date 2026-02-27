import { useState, useCallback } from "react";
import type { GlobeMarker, AttackOrigin, AttackDestination, HoveredMarkerInfo, Rotation, GlobeMode } from "../types";
import { HIT_RADIUS } from "../constants";
import { isValidCoordinate, isVisible, clientToCanvas, buildProjection } from "../lib/geo";

interface UseGlobeHoverOptions {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  containerRef: React.RefObject<HTMLDivElement | null>;
  rotationRef: React.MutableRefObject<Rotation>;
  scaleRef: React.MutableRefObject<number>;
  mode: GlobeMode;
  markers: GlobeMarker[];
  attacks: AttackOrigin[];
  destination: AttackDestination;
}

/**
 * Hook that manages hover detection on globe markers.
 * 
 * @returns Object containing hover state and handler
 */
export function useGlobeHover({
  canvasRef,
  containerRef,
  rotationRef,
  scaleRef,
  mode,
  markers,
  attacks,
  destination,
}: UseGlobeHoverOptions) {
  const [hoveredMarker, setHoveredMarker] = useState<HoveredMarkerInfo | null>(null);

  const handleHover = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const proj = buildProjection(canvas.width, canvas.height, rotationRef.current, scaleRef.current);
      const r = proj.rotate();
      const centerFacing: [number, number] = [-r[0], -r[1]];
      const [cx, cy] = clientToCanvas(canvas, clientX, clientY);

      const canvasRect = canvas.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      const scaleX = canvasRect.width / canvas.width;
      const scaleY = canvasRect.height / canvas.height;

      let found: HoveredMarkerInfo | null = null;

      if (mode === "live-attack") {
        // Check attack origins
        for (const atk of attacks) {
          if (!isValidCoordinate(atk.lat, atk.lon)) continue;
          if (!isVisible(atk.lon, atk.lat, centerFacing)) continue;
          const pt = proj([atk.lon, atk.lat]);
          if (!pt) continue;
          const dx = cx - pt[0];
          const dy = cy - pt[1];
          if (Math.sqrt(dx * dx + dy * dy) <= HIT_RADIUS) {
            found = {
              label: atk.label,
              threatLevel: atk.threatLevel,
              attackCount: atk.attackCount,
              x: canvasRect.left - containerRect.left + pt[0] * scaleX,
              y: canvasRect.top - containerRect.top + pt[1] * scaleY,
            };
            break;
          }
        }

        // Check destination
        if (!found && isVisible(destination.lon, destination.lat, centerFacing)) {
          const pt = proj([destination.lon, destination.lat]);
          if (pt) {
            const dx = cx - pt[0];
            const dy = cy - pt[1];
            if (Math.sqrt(dx * dx + dy * dy) <= HIT_RADIUS) {
              found = {
                label: destination.label,
                isDestination: true,
                x: canvasRect.left - containerRect.left + pt[0] * scaleX,
                y: canvasRect.top - containerRect.top + pt[1] * scaleY,
              };
            }
          }
        }
      } else {
        // Check markers
        for (const m of markers) {
          if (!isValidCoordinate(m.lat, m.lon)) continue;
          if (!isVisible(m.lon, m.lat, centerFacing)) continue;
          const pt = proj([m.lon, m.lat]);
          if (!pt) continue;
          const dx = cx - pt[0];
          const dy = cy - pt[1];
          if (Math.sqrt(dx * dx + dy * dy) <= HIT_RADIUS) {
            found = {
              label: m.label,
              x: canvasRect.left - containerRect.left + pt[0] * scaleX,
              y: canvasRect.top - containerRect.top + pt[1] * scaleY,
            };
            break;
          }
        }
      }

      setHoveredMarker(found);
    },
    [canvasRef, containerRef, rotationRef, scaleRef, mode, markers, attacks, destination],
  );

  return {
    hoveredMarker,
    setHoveredMarker,
    handleHover,
  };
}
