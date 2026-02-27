"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import * as d3geo from "d3-geo";
import * as topojson from "topojson-client";
import { easeCubicInOut } from "d3-ease";
import type { Topology, GeometryCollection } from "topojson-specification";
import versor from "versor";

// ─── Types ────────────────────────────────────────────────────────────────────

type WorldAtlas = Topology<{
  countries: GeometryCollection;
  land: GeometryCollection;
}>;

export type Rotation = [number, number, number];
type Vec3 = [number, number, number];
type Quaternion = [number, number, number, number];

interface DragState {
  isDragging: boolean;
  v0: Vec3 | null;
  q0: Quaternion | null;
  r0: Rotation | null;
}

export interface GlobeColorScheme {
  /** Radial gradient center color of the ocean (default: "#1a2f4a") */
  seaFrom?: string;
  /** Radial gradient edge color of the ocean (default: "#0a1628") */
  seaTo?: string;
  /** Base fill color of land masses (default: "#1d4ed8") */
  land?: string;
}

// mode="default"     — plain globe with optional static markers
// mode="live-attack" — animated attack arcs from origins to a destination
export type GlobeMode = "default" | "live-attack";

export interface GlobeMarker {
  lat: number;
  lon: number;
  label?: string;
  color?: string;
}

export type ThreatLevel = "low" | "medium" | "high" | "critical";

export interface AttackOrigin {
  lat: number;
  lon: number;
  label?: string;
  threatLevel: ThreatLevel;
  attackCount?: number;
}

export interface AttackDestination {
  lat: number;
  lon: number;
  label?: string;
}

interface HoveredMarkerInfo {
  label?: string;
  threatLevel?: ThreatLevel;
  attackCount?: number;
  isDestination?: boolean;
  /** Relative to the container element (px) */
  x: number;
  y: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const THREAT_COLORS: Record<ThreatLevel, string> = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#eab308",
  low: "#22c55e",
};

const ARC_POINTS = 80;

const DEFAULT_DESTINATION: AttackDestination = {
  lat: -15.78,
  lon: -47.93,
  label: "Brasília",
};

// Default waypoints (continental centers, avoids open ocean) — used when waypoints prop is not set
export const DEFAULT_WAYPOINTS: Rotation[] = [
  [80, -25, 0],   // Americas
  [-15, -25, 0],  // Europe / Africa
  [-100, -25, 0], // Asia
  [-133, -20, 0], // Oceania
];
const ROTATE_SPEED_DEFAULT = 0.12;

// ─── Props ────────────────────────────────────────────────────────────────────

interface InteractiveGlobeProps {
  mode?: GlobeMode;
  // "default" mode
  markers?: GlobeMarker[];
  // "live-attack" mode
  attacks?: AttackOrigin[];
  destination?: AttackDestination;
  // shared
  autoRotate?: boolean;
  /** When provided, auto-rotation jumps between these positions with eased interpolation instead of continuous spin */
  waypoints?: Rotation[];
  /** Pause between waypoints in milliseconds (default: 0) */
  waypointPauseMs?: number;
  colors?: GlobeColorScheme;
  className?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isVisible(lon: number, lat: number, centerFacing: [number, number]) {
  return d3geo.geoDistance([lon, lat], centerFacing) < Math.PI / 2;
}

function isValidCoordinate(lat: number, lon: number): boolean {
  return lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
}

function getMarkerRadius(attackCount: number = 1): number {
  return Math.min(3.5 + Math.log(attackCount + 1) * 1.5, 10);
}

type LabelBBox = { x1: number; y1: number; x2: number; y2: number };

/** Draw label with a rounded semi-transparent background pill instead of shadowBlur.
 * Truncates with ellipsis if the rendered text exceeds maxLabelWidth (3.3). */
function drawLabelWithBg(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  x: number,
  y: number,
  color: string,
  bboxes: LabelBBox[],
  maxLabelWidth = 120,
): boolean {
  // Truncate with ellipsis if text is too wide
  let text = rawText;
  if (ctx.measureText(text).width > maxLabelWidth) {
    let truncated = text;
    while (truncated.length > 1 && ctx.measureText(truncated + "\u2026").width > maxLabelWidth) {
      truncated = truncated.slice(0, -1);
    }
    text = truncated + "\u2026";
  }
  const PAD_X = 4;
  const PAD_Y = 2;
  const RADIUS = 3;
  const metrics = ctx.measureText(text);
  const w = metrics.width + PAD_X * 2;
  const h = 14;
  const rx = x - PAD_X;
  const ry = y - h + PAD_Y;
  const box: LabelBBox = { x1: rx, y1: ry, x2: rx + w, y2: ry + h };
  if (bboxes.some((b) => box.x1 < b.x2 && box.x2 > b.x1 && box.y1 < b.y2 && box.y2 > b.y1)) {
    return false;
  }
  bboxes.push(box);
  ctx.fillStyle = "rgba(8,15,30,0.65)";
  ctx.beginPath();
  ctx.roundRect(rx, ry, w, h, RADIUS);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  return true;
}

/** Try to place a label around marker center (mx, my) without colliding.
 * Tries 4 quadrants: bottom-right → bottom-left → top-right → top-left. */
function drawLabelAutoPlace(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  mx: number,
  my: number,
  color: string,
  bboxes: LabelBBox[],
): boolean {
  const PAD_X = 4;
  const GAP = 11;
  // Measure truncated width for accurate left-side offset
  let text = rawText;
  if (ctx.measureText(text).width > 120) {
    let t = text;
    while (t.length > 1 && ctx.measureText(t + "\u2026").width > 120) t = t.slice(0, -1);
    text = t + "\u2026";
  }
  const tw = ctx.measureText(text).width + PAD_X * 2;
  // dxRight: left edge of bg sits GAP px to the right of marker center
  // dxLeft:  right edge of bg sits GAP px to the left of marker center
  const dxRight =  GAP + PAD_X;
  const dxLeft  = -(tw + GAP - PAD_X);
  const candidates: Array<[number, number]> = [
    [dxRight,  20],   // bottom-right (default)
    [dxLeft,   20],   // bottom-left
    [dxRight, -20],   // top-right
    [dxLeft,  -20],   // top-left
  ];
  for (const [dx, dy] of candidates) {
    if (drawLabelWithBg(ctx, rawText, mx + dx, my + dy, color, bboxes)) return true;
  }
  return false;
}

export function InteractiveGlobe({
  mode = "default",
  markers = [],
  attacks = [],
  destination = DEFAULT_DESTINATION,
  autoRotate = true,
  waypoints,
  waypointPauseMs = 0,
  colors,
  className = "",
}: InteractiveGlobeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rotationRef = useRef<Rotation>([0, -25, 0]);
  const dragRef = useRef<DragState>({
    isDragging: false,
    v0: null,
    q0: null,
    r0: null,
  });
  const worldRef = useRef<WorldAtlas | null>(null);
  const scaleRef = useRef(1);
  const [isLoading, setIsLoading] = useState(true);
  const [hoveredMarker, setHoveredMarker] = useState<HoveredMarkerInfo | null>(null);

  // Inertia refs
  const velocityRef = useRef<[number, number]>([0, 0]);
  const prevDragRef = useRef<{ x: number; y: number } | null>(null);
  const isInertiaActiveRef = useRef(false);

  // Splash/shockwave refs (3.1)
  const splashesRef = useRef<Array<{ x: number; y: number; startTime: number; color: string }>>([]);
  const arcPrevTRef = useRef<number[]>([]);

  // Dirty flag ref (3.4)
  const lastDrawnHashRef = useRef<string>("");

  // "default" mode refs
  const markersRef = useRef<GlobeMarker[]>(markers);
  useEffect(() => { markersRef.current = markers; }, [markers]);

  // "live-attack" mode refs
  const attacksRef = useRef<AttackOrigin[]>(attacks);
  const destRef = useRef<AttackDestination>(destination);
  useEffect(() => { attacksRef.current = attacks; }, [attacks]);
  useEffect(() => { destRef.current = destination; }, [destination]);

  // colors ref
  const colorsRef = useRef<GlobeColorScheme | undefined>(colors);
  useEffect(() => { colorsRef.current = colors; }, [colors]);

  // Waypoint props refs
  const waypointsRef = useRef<Rotation[]>(waypoints ?? []);
  useEffect(() => { waypointsRef.current = waypoints ?? []; }, [waypoints]);
  const waypointPauseMsRef = useRef(waypointPauseMs);
  useEffect(() => { waypointPauseMsRef.current = waypointPauseMs; }, [waypointPauseMs]);

  // Waypoint auto-rotate state
  const waypointIdxRef = useRef(0);
  const pauseUntilRef = useRef(0);
  const waypointStartRef = useRef<Rotation>([0, -25, 0]);
  const waypointProgressRef = useRef(0);

  // Load world atlas once
  useEffect(() => {
    import("world-atlas/countries-110m.json").then((mod) => {
      worldRef.current = mod.default as unknown as WorldAtlas;
      setIsLoading(false);
    });
  }, []);

  // ── Projection ──────────────────────────────────────────────────────────────

  const buildProjection = useCallback(
    (width: number, height: number, rotation: Rotation, scale = 1) =>
      d3geo
        .geoOrthographic()
        .scale((Math.min(width, height) / 2 - 2) * scale)
        .translate([width / 2, height / 2])
        .clipAngle(90)
        .rotate(rotation),
    [],
  );

  // ── Draw ────────────────────────────────────────────────────────────────────

  const draw = useCallback(
    (time: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const { width, height } = canvas;
      const proj = buildProjection(width, height, rotationRef.current, scaleRef.current);
      const path = d3geo.geoPath(proj, ctx);

      ctx.clearRect(0, 0, width, height);

      // Globe background
      const c = colorsRef.current;
      const seaFrom = c?.seaFrom ?? "#1f3a5f";
      const seaTo   = c?.seaTo   ?? "#0b1829";
      const landColor = c?.land  ?? "#2563eb";

      ctx.beginPath();
      path({ type: "Sphere" });
      // 2.4 — gradient centre follows the rotation angle
      const angle = (rotationRef.current[0] * Math.PI) / 180;
      const offsetX = Math.cos(angle) * width * 0.12;
      const offsetY = Math.sin(angle * 0.5) * height * 0.08;
      const grad = ctx.createRadialGradient(
        width / 2 + offsetX, height / 2 - offsetY, 0,
        width / 2, height / 2, Math.min(width, height) / 2 - 2,
      );
      grad.addColorStop(0, seaFrom);
      grad.addColorStop(1, seaTo);
      ctx.fillStyle = grad;
      ctx.fill();

      // Graticule
      ctx.beginPath();
      path(d3geo.geoGraticule()());
      ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
      ctx.lineWidth = 0.5;
      ctx.stroke();

      // Land + borders
      const world = worldRef.current;
      if (world) {
        const land = topojson.feature(world, world.objects.land);
        const borders = topojson.mesh(world, world.objects.countries, (a, b) => a !== b);

        ctx.beginPath(); path(land);
        ctx.fillStyle = landColor; ctx.fill();

        ctx.beginPath(); path(land);
        ctx.fillStyle = "rgba(59, 130, 246, 0.25)"; ctx.fill();

        ctx.beginPath(); path(borders);
        ctx.strokeStyle = "rgba(186, 230, 253, 0.4)";
        ctx.lineWidth = 0.6; ctx.stroke();
      }

      // Sphere outline
      ctx.beginPath(); path({ type: "Sphere" });
      ctx.strokeStyle = "rgba(100, 150, 220, 0.25)";
      ctx.lineWidth = 1.5; ctx.stroke();

      const r = proj.rotate();
      const centerFacing: [number, number] = [-r[0], -r[1]];
      // Per-frame label bounding boxes for collision detection (2.6)
      const labelBBoxes: LabelBBox[] = [];

      // ── mode="default" ────────────────────────────────────────────────────
      if (mode === "default") {
        markersRef.current.forEach(({ lat, lon, label, color = "#ef4444" }) => {
          if (!isValidCoordinate(lat, lon)) return;
          if (!isVisible(lon, lat, centerFacing)) return;
          const pt = proj([lon, lat]);
          if (!pt) return;
          const [x, y] = pt;

          ctx.beginPath();
          ctx.arc(x, y, 8, 0, Math.PI * 2);
          ctx.strokeStyle = `${color}60`;
          ctx.lineWidth = 1.5; ctx.stroke();

          ctx.beginPath();
          ctx.arc(x, y, 4, 0, Math.PI * 2);
          ctx.fillStyle = color; ctx.fill();

          if (label) {
            ctx.font = "bold 11px system-ui, sans-serif";
            drawLabelAutoPlace(ctx, label, x, y, "#f1f5f9", labelBBoxes);
          }
        });
      }

      // ── mode="live-attack" ────────────────────────────────────────────────
      if (mode === "live-attack") {
        const dest = destRef.current;
        const currentAttacks = attacksRef.current;

        // Attack arcs
        currentAttacks.forEach((attack, idx) => {
          if (!isValidCoordinate(attack.lat, attack.lon)) return;
          const color = THREAT_COLORS[attack.threatLevel];
          const phaseOffset = idx / Math.max(currentAttacks.length, 1);
          const interpolate = d3geo.geoInterpolate(
            [attack.lon, attack.lat],
            [dest.lon, dest.lat],
          );
          const gcPoints: Array<[number, number]> = Array.from(
            { length: ARC_POINTS + 1 },
            (_, i) => interpolate(i / ARC_POINTS) as [number, number],
          );

          // Base arc (semi-transparent full path)
          ctx.beginPath();
          path({ type: "LineString", coordinates: gcPoints });
          ctx.strokeStyle = `${color}30`;
          ctx.lineWidth = 1.2; ctx.stroke();

          // Traveling light + fading trail
          const SPEED = 0.00025;
          const t = ((time * SPEED + phaseOffset) % 1 + 1) % 1;
          // Splash detection: fire when arc head crosses 95% of trajectory (3.1)
          const prevT = arcPrevTRef.current[idx] ?? t;
          if (prevT < 0.95 && t >= 0.95) {
            if (isVisible(dest.lon, dest.lat, centerFacing)) {
              const splashPt = proj([dest.lon, dest.lat]);
              if (splashPt) {
                splashesRef.current.push({ x: splashPt[0], y: splashPt[1], startTime: time, color: THREAT_COLORS[attack.threatLevel] });
              }
            }
          }
          arcPrevTRef.current[idx] = t;
          const TRAIL_LEN = 10;
          const trailPoints: Array<{ x: number; y: number }> = [];

          for (let j = TRAIL_LEN; j >= 0; j--) {
            const tSample = t - j * (SPEED * 16);
            if (tSample < 0) continue;
            const [sLon, sLat] = interpolate(tSample) as [number, number];
            if (!isVisible(sLon, sLat, centerFacing)) continue;
            const pt = proj([sLon, sLat]);
            if (!pt) continue;
            trailPoints.push({ x: pt[0], y: pt[1] });
          }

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

          const headPt = trailPoints[trailPoints.length - 1];
          if (headPt) {
            const glow = ctx.createRadialGradient(headPt.x, headPt.y, 0, headPt.x, headPt.y, 7);
            glow.addColorStop(0, `${color}cc`);
            glow.addColorStop(1, `${color}00`);
            ctx.beginPath(); ctx.arc(headPt.x, headPt.y, 7, 0, Math.PI * 2);
            ctx.fillStyle = glow; ctx.fill();
            ctx.beginPath(); ctx.arc(headPt.x, headPt.y, 2.5, 0, Math.PI * 2);
            ctx.fillStyle = "#ffffff"; ctx.fill();
          }
        });

        // Origin pulsing markers
        currentAttacks.forEach((attack) => {
          if (!isValidCoordinate(attack.lat, attack.lon)) return;
          if (!isVisible(attack.lon, attack.lat, centerFacing)) return;
          const pt = proj([attack.lon, attack.lat]);
          if (!pt) return;
          const [x, y] = pt;
          const color = THREAT_COLORS[attack.threatLevel];
          const markerRadius = getMarkerRadius(attack.attackCount);

          for (let ring = 0; ring < 3; ring++) {
            const phase = (time * 0.001 + ring * 0.4) % 1;
            ctx.beginPath();
            ctx.arc(x, y, markerRadius + phase * 14, 0, Math.PI * 2);
            ctx.strokeStyle = `${color}${Math.round((1 - phase) * 0.6 * 255).toString(16).padStart(2, "0")}`;
            ctx.lineWidth = 1.5; ctx.stroke();
          }

          ctx.beginPath(); ctx.arc(x, y, markerRadius, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.shadowColor = color; ctx.shadowBlur = 6;
          ctx.fill(); ctx.shadowBlur = 0;

          if (attack.label) {
            ctx.font = "bold 10px system-ui, sans-serif";
            drawLabelAutoPlace(ctx, attack.label, x, y, color, labelBBoxes);
          }
        });

        // Splashes / shockwaves (3.1)
        const SPLASH_DURATION = 400;
        splashesRef.current = splashesRef.current.filter((s) => time - s.startTime < SPLASH_DURATION);
        splashesRef.current.forEach((splash) => {
          const progress = (time - splash.startTime) / SPLASH_DURATION;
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

        // Destination marker
        if (isVisible(dest.lon, dest.lat, centerFacing)) {
          const pt = proj([dest.lon, dest.lat]);
          if (pt) {
            const [x, y] = pt;
            const dc = "#38bdf8";
            for (const [rad, alpha] of [[14, "40"], [10, "70"], [6, "aa"]] as const) {
              ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2);
              ctx.strokeStyle = `${dc}${alpha}`;
              ctx.lineWidth = 1.5; ctx.stroke();
            }
            ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2);
            ctx.fillStyle = dc; ctx.shadowColor = dc; ctx.shadowBlur = 8;
            ctx.fill(); ctx.shadowBlur = 0;

            if (dest.label) {
              ctx.font = "bold 10px system-ui, sans-serif";
              drawLabelAutoPlace(ctx, dest.label, x, y, "#e0f2fe", labelBBoxes);
            }
          }
        }
      }
    },
    [buildProjection, mode],
  );

  // ── Animation loop ──────────────────────────────────────────────────────────

  useEffect(() => {
    let frameId: number;

    const tick = (time: number) => {
      // Apply inertia decay inside the main loop so it never races with auto-rotate
      if (isInertiaActiveRef.current) {
        const DECAY = 0.92;
        const [vx, vy] = velocityRef.current;
        if (Math.abs(vx) < 0.01 && Math.abs(vy) < 0.01) {
          isInertiaActiveRef.current = false;
          velocityRef.current = [0, 0];
          // Reset waypoint start from the exact position where inertia stopped
          // so the eased auto-rotate has no discontinuity
          waypointStartRef.current = [...rotationRef.current] as Rotation;
          waypointProgressRef.current = 0;
        } else {
          rotationRef.current = [
            rotationRef.current[0] + vx,
            Math.max(-60, Math.min(60, rotationRef.current[1] + vy)),
            rotationRef.current[2],
          ];
          velocityRef.current = [vx * DECAY, vy * DECAY];
        }
      }

      if (!dragRef.current.isDragging && !isInertiaActiveRef.current && autoRotate) {
        const wps = waypointsRef.current;
        if (wps.length > 0) {
          if (time >= pauseUntilRef.current) {
            const target  = wps[waypointIdxRef.current][0];
            const targetY = wps[waypointIdxRef.current][1];
            const targetZ = wps[waypointIdxRef.current][2];
            const start   = waypointStartRef.current[0];
            const startY  = waypointStartRef.current[1];
            const startZ  = waypointStartRef.current[2];
            const deltaX  = ((target - start + 540) % 360) - 180;
            const deltaY  = targetY - startY;
            const deltaZ  = targetZ - startZ;
            // Advance normalised progress (~2 s per waypoint at 60 fps)
            waypointProgressRef.current = Math.min(1, waypointProgressRef.current + 0.008);
            const eased = easeCubicInOut(waypointProgressRef.current);
            if (waypointProgressRef.current >= 1) {
              rotationRef.current = [target, targetY, targetZ];
              pauseUntilRef.current = time + waypointPauseMsRef.current;
              waypointStartRef.current = [...rotationRef.current] as Rotation;
              waypointProgressRef.current = 0;
              waypointIdxRef.current = (waypointIdxRef.current + 1) % wps.length;
            } else {
              rotationRef.current = [
                start + deltaX * eased,
                startY + deltaY * eased,
                startZ + deltaZ * eased,
              ];
            }
          }
        } else {
          rotationRef.current = [
            rotationRef.current[0] + ROTATE_SPEED_DEFAULT,
            rotationRef.current[1],
            rotationRef.current[2],
          ];
        }
      }
      // 3.4 Dirty flag: skip canvas redraw when in default static mode and nothing changed
      if (mode === "default" && !autoRotate && !dragRef.current.isDragging && !isInertiaActiveRef.current) {
        const hash = `${rotationRef.current[0].toFixed(3)},${rotationRef.current[1].toFixed(3)},${scaleRef.current.toFixed(3)}`;
        if (hash !== lastDrawnHashRef.current) {
          lastDrawnHashRef.current = hash;
          draw(time);
        }
      } else {
        draw(time);
      }
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [draw, autoRotate]);

  // ── Resize ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.parentElement) return;
    const syncSize = () => {
      canvas.width = canvas.parentElement!.offsetWidth;
      canvas.height = canvas.parentElement!.offsetHeight;
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas.parentElement!);
    return () => ro.disconnect();
  }, []);

  // ── Drag ────────────────────────────────────────────────────────────────────

  const buildProjForCanvas = useCallback(
    (canvas: HTMLCanvasElement) =>
      buildProjection(canvas.width, canvas.height, rotationRef.current, scaleRef.current),
    [buildProjection],
  );

  const clientToCanvas = (
    canvas: HTMLCanvasElement,
    clientX: number,
    clientY: number,
  ): [number, number] => {
    const rect = canvas.getBoundingClientRect();
    return [
      (clientX - rect.left) * (canvas.width / rect.width),
      (clientY - rect.top) * (canvas.height / rect.height),
    ];
  };

  const handleDragStart = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const spherical = buildProjForCanvas(canvas).invert!(clientToCanvas(canvas, clientX, clientY));
      if (!spherical) return;
      const r0: Rotation = [...rotationRef.current] as Rotation;
      dragRef.current = { isDragging: true, v0: versor.cartesian(spherical), r0, q0: versor(r0) };
    },
    [buildProjForCanvas],
  );

  const handleDragMove = useCallback(
    (clientX: number, clientY: number) => {
      const { isDragging, v0, q0, r0 } = dragRef.current;
      if (!isDragging || !v0 || !q0 || !r0) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const [cx, cy] = clientToCanvas(canvas, clientX, clientY);
      const spherical = buildProjection(canvas.width, canvas.height, r0, scaleRef.current).invert!([cx, cy]);
      if (!spherical) return;
      const q1 = versor.multiply(q0, versor.delta(v0, versor.cartesian(spherical)));
      const newRotation = versor.rotation(q1);

      // Track velocity for inertia
      if (prevDragRef.current) {
        velocityRef.current = [
          newRotation[0] - rotationRef.current[0],
          newRotation[1] - rotationRef.current[1],
        ];
      }
      prevDragRef.current = { x: clientX, y: clientY };
      rotationRef.current = newRotation;
    },
    [buildProjection],
  );

  const handleDragEnd = useCallback(() => {
    dragRef.current = { isDragging: false, v0: null, q0: null, r0: null };
    prevDragRef.current = null;

    // Activate inertia in the main tick loop.
    // Waypoint start is reset when inertia *ends*, not here, to avoid a jump.
    if (Math.abs(velocityRef.current[0]) > 0.01 || Math.abs(velocityRef.current[1]) > 0.01) {
      isInertiaActiveRef.current = true;
    } else {
      // No inertia: safe to reset waypoint immediately
      waypointStartRef.current = [...rotationRef.current] as Rotation;
      waypointProgressRef.current = 0;
    }
  }, []);

  // ── Hover detection (2.2 / 2.3) ────────────────────────────────────────────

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
      const HIT = 14;

      let found: HoveredMarkerInfo | null = null;

      if (mode === "live-attack") {
        for (const atk of attacksRef.current) {
          if (!isValidCoordinate(atk.lat, atk.lon)) continue;
          if (!isVisible(atk.lon, atk.lat, centerFacing)) continue;
          const pt = proj([atk.lon, atk.lat]);
          if (!pt) continue;
          const dx = cx - pt[0], dy = cy - pt[1];
          if (Math.sqrt(dx * dx + dy * dy) <= HIT) {
            found = {
              label: atk.label,
              threatLevel: atk.threatLevel,
              attackCount: atk.attackCount,
              x: canvasRect.left - containerRect.left + pt[0] * scaleX,
              y: canvasRect.top  - containerRect.top  + pt[1] * scaleY,
            };
            break;
          }
        }
        if (!found) {
          const dest = destRef.current;
          if (isVisible(dest.lon, dest.lat, centerFacing)) {
            const pt = proj([dest.lon, dest.lat]);
            if (pt) {
              const dx = cx - pt[0], dy = cy - pt[1];
              if (Math.sqrt(dx * dx + dy * dy) <= HIT) {
                found = {
                  label: dest.label,
                  isDestination: true,
                  x: canvasRect.left - containerRect.left + pt[0] * scaleX,
                  y: canvasRect.top  - containerRect.top  + pt[1] * scaleY,
                };
              }
            }
          }
        }
      } else {
        for (const m of markersRef.current) {
          if (!isValidCoordinate(m.lat, m.lon)) continue;
          if (!isVisible(m.lon, m.lat, centerFacing)) continue;
          const pt = proj([m.lon, m.lat]);
          if (!pt) continue;
          const dx = cx - pt[0], dy = cy - pt[1];
          if (Math.sqrt(dx * dx + dy * dy) <= HIT) {
            found = {
              label: m.label,
              x: canvasRect.left - containerRect.left + pt[0] * scaleX,
              y: canvasRect.top  - containerRect.top  + pt[1] * scaleY,
            };
            break;
          }
        }
      }

      setHoveredMarker(found);
    },
    [buildProjection, mode],
  );

  // ── Drag & hover events ──────────────────────────────────────────────────────

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const md = (e: MouseEvent) => handleDragStart(e.clientX, e.clientY);
    const mm = (e: MouseEvent) => {
      handleDragMove(e.clientX, e.clientY);
      handleHover(e.clientX, e.clientY);
    };
    const ml = () => setHoveredMarker(null);
    const ts = (e: TouchEvent) => { e.preventDefault(); handleDragStart(e.touches[0].clientX, e.touches[0].clientY); };
    const tm = (e: TouchEvent) => { e.preventDefault(); handleDragMove(e.touches[0].clientX, e.touches[0].clientY); };
    canvas.addEventListener("mousedown", md);
    window.addEventListener("mousemove", mm);
    window.addEventListener("mouseup", handleDragEnd);
    canvas.addEventListener("mouseleave", ml);
    canvas.addEventListener("touchstart", ts, { passive: false });
    canvas.addEventListener("touchmove", tm, { passive: false });
    canvas.addEventListener("touchend", handleDragEnd);
    return () => {
      canvas.removeEventListener("mousedown", md);
      window.removeEventListener("mousemove", mm);
      window.removeEventListener("mouseup", handleDragEnd);
      canvas.removeEventListener("mouseleave", ml);
      canvas.removeEventListener("touchstart", ts);
      canvas.removeEventListener("touchmove", tm);
      canvas.removeEventListener("touchend", handleDragEnd);
    };
  }, [handleDragStart, handleDragMove, handleDragEnd, handleHover]);

  // ── Zoom (wheel) ────────────────────────────────────────────────────────

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY * -0.001;
      scaleRef.current = Math.max(0.5, Math.min(3, scaleRef.current + delta));
    };
    canvas.addEventListener("wheel", handleWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", handleWheel);
  }, []);

  // ── Keyboard navigation (3.2) ────────────────────────────────────────────────

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ROTATE_STEP = 5;
    const ZOOM_STEP = 0.1;
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowLeft":
          e.preventDefault();
          rotationRef.current = [rotationRef.current[0] - ROTATE_STEP, rotationRef.current[1], rotationRef.current[2]];
          break;
        case "ArrowRight":
          e.preventDefault();
          rotationRef.current = [rotationRef.current[0] + ROTATE_STEP, rotationRef.current[1], rotationRef.current[2]];
          break;
        case "ArrowUp":
          e.preventDefault();
          rotationRef.current = [rotationRef.current[0], Math.max(-60, rotationRef.current[1] - ROTATE_STEP), rotationRef.current[2]];
          break;
        case "ArrowDown":
          e.preventDefault();
          rotationRef.current = [rotationRef.current[0], Math.min(60, rotationRef.current[1] + ROTATE_STEP), rotationRef.current[2]];
          break;
        case "+":
        case "=":
          e.preventDefault();
          scaleRef.current = Math.min(3, scaleRef.current + ZOOM_STEP);
          break;
        case "-":
          e.preventDefault();
          scaleRef.current = Math.max(0.5, scaleRef.current - ZOOM_STEP);
          break;
      }
    };
    container.addEventListener("keydown", handleKeyDown);
    return () => container.removeEventListener("keydown", handleKeyDown);
  }, []);

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div ref={containerRef} tabIndex={0} className={`relative h-full w-full select-none overflow-hidden focus:outline-none ${className}`}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Globo 3D interativo mostrando ${
          mode === "live-attack"
            ? `${attacksRef.current.length} origens de ataque`
            : `${markersRef.current.length} marcadores`
        }`}
        className={`h-full w-full ${hoveredMarker ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"}`}
      />

      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-600 border-t-blue-500" />
        </div>
      )}

      {/* Tooltip (2.3) */}
      {hoveredMarker && (hoveredMarker.label || hoveredMarker.threatLevel) && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-slate-700 bg-slate-900/95 px-3 py-2 text-xs shadow-lg backdrop-blur-sm"
          style={{ left: hoveredMarker.x, top: hoveredMarker.y - 10 }}
        >
          {hoveredMarker.isDestination && (
            <p className="mb-1 font-semibold text-sky-300">Destino</p>
          )}
          {hoveredMarker.label && (
            <p className="font-semibold text-slate-100">{hoveredMarker.label}</p>
          )}
          {hoveredMarker.threatLevel && (
            <div className="mt-1 flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: THREAT_COLORS[hoveredMarker.threatLevel] }}
              />
              <span style={{ color: THREAT_COLORS[hoveredMarker.threatLevel] }}>
                {hoveredMarker.threatLevel === "critical" ? "Crítico"
                  : hoveredMarker.threatLevel === "high" ? "Alto"
                  : hoveredMarker.threatLevel === "medium" ? "Médio"
                  : "Baixo"}
              </span>
            </div>
          )}
          {hoveredMarker.attackCount !== undefined && (
            <p className="mt-1 text-slate-400">
              {hoveredMarker.attackCount} ataque{hoveredMarker.attackCount !== 1 ? "s" : ""}
            </p>
          )}
        </div>
      )}

      {mode === "live-attack" && !isLoading && (
        <div className="absolute bottom-4 right-4 rounded-lg border border-slate-700 bg-slate-900/90 p-3 backdrop-blur-sm">
          <p className="mb-2 text-xs font-semibold text-slate-300">Origem dos Ataques</p>
          <div className="flex flex-col gap-1.5">
            {(
              [
                { level: "critical", label: "Crítico" },
                { level: "high", label: "Alto" },
                { level: "medium", label: "Médio" },
                { level: "low", label: "Baixo" },
              ] as const
            ).map(({ level, label }) => (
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
      )}
    </div>
  );
}
