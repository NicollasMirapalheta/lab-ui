import type { GeoPath } from "d3-geo";
import type { AttackOrigin, AttackDestination, LabelBBox, Splash, ArcGeoData } from "../../types";
import { THREAT_COLORS, ARC_SPEED, ARC_TRAIL_LENGTH, SPLASH_TRIGGER_THRESHOLD } from "../../constants";
import { isValidCoordinate, isVisible, getMarkerRadius } from "../geo";
import { drawLabelAutoPlace } from "./drawHelpers";

/**
 * Renders the "live-attack" mode: animated attack arcs, origin/destination markers, and splashes.
 * 
 * @param ctx Canvas 2D context
 * @param path D3 geo path generator
 * @param attacks Array of attack origins
 * @param destination Attack destination
 * @param centerFacing Center coordinates of the visible hemisphere
 * @param labelBBoxes Array to track label bounding boxes for collision detection
 * @param time Current animation time (ms)
 * @param arcGeoDataCache Map of cached arc interpolation data
 * @param arcPrevT Array tracking previous arc progress for splash detection
 * @param splashes Array of active splash effects
 */
export function drawLiveAttackMode(
  ctx: CanvasRenderingContext2D,
  path: GeoPath<any, any>,
  attacks: AttackOrigin[],
  destination: AttackDestination,
  centerFacing: [number, number],
  labelBBoxes: LabelBBox[],
  time: number,
  arcGeoDataCache: Map<string, ArcGeoData>,
  arcPrevT: number[],
  splashes: Splash[],
): number[] {
  const proj = path.projection();
  if (!proj || typeof proj !== "function") return arcPrevT;
  
  const newArcPrevT: number[] = [];

  // ── Attack Arcs ─────────────────────────────────────────────────────────────

  attacks.forEach((attack, idx) => {
    if (!isValidCoordinate(attack.lat, attack.lon)) {
      newArcPrevT[idx] = 0;
      return;
    }

    const key = `${attack.lat},${attack.lon}->${destination.lat},${destination.lon}`;
    const arcData = arcGeoDataCache.get(key);
    if (!arcData) {
      newArcPrevT[idx] = 0;
      return;
    }

    const { interpolate, gcPoints } = arcData;
    const color = THREAT_COLORS[attack.threatLevel];
    const phaseOffset = idx / Math.max(attacks.length, 1);

    // Base arc (semi-transparent full path)
    ctx.beginPath();
    path({ type: "LineString", coordinates: gcPoints });
    ctx.strokeStyle = `${color}30`;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Traveling light + fading trail
    const t = ((time * ARC_SPEED + phaseOffset) % 1 + 1) % 1;

    // Splash detection: fire when arc head crosses 95% of trajectory
    const prevT = arcPrevT[idx] ?? t;
    if (prevT < SPLASH_TRIGGER_THRESHOLD && t >= SPLASH_TRIGGER_THRESHOLD) {
      if (isVisible(destination.lon, destination.lat, centerFacing)) {
        const splashPt = proj([destination.lon, destination.lat]);
        if (splashPt) {
          splashes.push({
            x: splashPt[0],
            y: splashPt[1],
            startTime: time,
            color: THREAT_COLORS[attack.threatLevel],
          });
        }
      }
    }
    newArcPrevT[idx] = t;

    const trailPoints: Array<{ x: number; y: number }> = [];

    for (let j = ARC_TRAIL_LENGTH; j >= 0; j--) {
      const tSample = t - j * (ARC_SPEED * 16);
      if (tSample < 0) continue;
      const [sLon, sLat] = interpolate(tSample) as [number, number];
      if (!isVisible(sLon, sLat, centerFacing)) continue;
      const pt = proj([sLon, sLat]);
      if (!pt) continue;
      trailPoints.push({ x: pt[0], y: pt[1] });
    }

    // Draw trail
    if (trailPoints.length > 1) {
      for (let j = 0; j < trailPoints.length - 1; j++) {
        const alpha = (j / (trailPoints.length - 1)) * 0.8;
        ctx.beginPath();
        ctx.moveTo(trailPoints[j].x, trailPoints[j].y);
        ctx.lineTo(trailPoints[j + 1].x, trailPoints[j + 1].y);
        ctx.strokeStyle = `${color}${Math.round(alpha * 255).toString(16).padStart(2, "0")}`;
        ctx.lineWidth = 1 + (j / (trailPoints.length - 1)) * 2;
        ctx.stroke();
      }
    }

    // Draw head glow
    const headPt = trailPoints[trailPoints.length - 1];
    if (headPt) {
      const glow = ctx.createRadialGradient(headPt.x, headPt.y, 0, headPt.x, headPt.y, 7);
      glow.addColorStop(0, `${color}cc`);
      glow.addColorStop(1, `${color}00`);
      ctx.beginPath();
      ctx.arc(headPt.x, headPt.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(headPt.x, headPt.y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    }
  });

  // ── Origin Pulsing Markers ──────────────────────────────────────────────────

  attacks.forEach((attack) => {
    if (!isValidCoordinate(attack.lat, attack.lon)) return;
    if (!isVisible(attack.lon, attack.lat, centerFacing)) return;
    const pt = proj([attack.lon, attack.lat]);
    if (!pt) return;
    const [x, y] = pt;
    const color = THREAT_COLORS[attack.threatLevel];
    const markerRadius = getMarkerRadius(attack.attackCount);

    // Pulsing rings
    for (let ring = 0; ring < 3; ring++) {
      const phase = (time * 0.001 + ring * 0.4) % 1;
      ctx.beginPath();
      ctx.arc(x, y, markerRadius + phase * 14, 0, Math.PI * 2);
      ctx.strokeStyle = `${color}${Math.round((1 - phase) * 0.6 * 255).toString(16).padStart(2, "0")}`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Core marker
    ctx.beginPath();
    ctx.arc(x, y, markerRadius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 6;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Label
    if (attack.label) {
      ctx.font = "bold 10px system-ui, sans-serif";
      drawLabelAutoPlace(ctx, attack.label, x, y, color, labelBBoxes);
    }
  });

  // ── Destination Marker ──────────────────────────────────────────────────────

  if (isVisible(destination.lon, destination.lat, centerFacing)) {
    const pt = proj([destination.lon, destination.lat]);
    if (pt) {
      const [x, y] = pt;
      const dc = "#38bdf8";

      // Concentric rings
      for (const [rad, alpha] of [[14, "40"], [10, "70"], [6, "aa"]] as const) {
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.strokeStyle = `${dc}${alpha}`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Core
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = dc;
      ctx.shadowColor = dc;
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Label
      if (destination.label) {
        ctx.font = "bold 10px system-ui, sans-serif";
        drawLabelAutoPlace(ctx, destination.label, x, y, "#e0f2fe", labelBBoxes);
      }
    }
  }

  return newArcPrevT;
}

/**
 * Renders splash/shockwave effects and prunes expired splashes.
 * 
 * @param ctx Canvas 2D context
 * @param time Current animation time (ms)
 * @param splashes Array of active splashes
 * @param duration Splash animation duration in milliseconds
 * @returns Filtered array of active splashes
 */
export function drawAndPruneSplashes(
  ctx: CanvasRenderingContext2D,
  time: number,
  splashes: Splash[],
  duration: number,
): Splash[] {
  const activeSplashes = splashes.filter((s) => time - s.startTime < duration);

  activeSplashes.forEach((splash) => {
    const progress = (time - splash.startTime) / duration;
    for (let ring = 0; ring < 2; ring++) {
      const ringProgress = Math.min(1, progress * 1.5 - ring * 0.35);
      if (ringProgress <= 0) continue;
      const radius = ringProgress * 22;
      const alpha = (1 - ringProgress) * 0.8;
      ctx.beginPath();
      ctx.arc(splash.x, splash.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = `${splash.color}${Math.round(alpha * 255).toString(16).padStart(2, "0")}`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  });

  return activeSplashes;
}
