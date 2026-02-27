import type { GeoPath } from "d3-geo";
import type { GlobeMarker, LabelBBox } from "../../types";
import { isValidCoordinate, isVisible } from "../geo";
import { drawLabelAutoPlace } from "./drawHelpers";

/**
 * Renders the "default" mode: static markers on the globe.
 * 
 * @param ctx Canvas 2D context
 * @param path D3 geo path generator
 * @param markers Array of markers to render
 * @param centerFacing Center coordinates of the visible hemisphere
 * @param labelBBoxes Array to track label bounding boxes for collision detection
 */
export function drawDefaultMode(
  ctx: CanvasRenderingContext2D,
  path: GeoPath<any, any>,
  markers: GlobeMarker[],
  centerFacing: [number, number],
  labelBBoxes: LabelBBox[],
): void {
  const proj = path.projection();
  if (!proj || typeof proj !== "function") return;
  
  markers.forEach(({ lat, lon, label, color = "#ef4444" }) => {
    if (!isValidCoordinate(lat, lon)) return;
    if (!isVisible(lon, lat, centerFacing)) return;
    
    const pt = proj([lon, lat]);
    if (!pt) return;
    const [x, y] = pt;

    // Outer ring (halo)
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.strokeStyle = `${color}60`;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner dot
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

    // Label
    if (label) {
      ctx.font = "bold 11px system-ui, sans-serif";
      drawLabelAutoPlace(ctx, label, x, y, "#f1f5f9", labelBBoxes);
    }
  });
}
