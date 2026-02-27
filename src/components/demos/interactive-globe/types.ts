// ─── Core Types ───────────────────────────────────────────────────────────────

export type Rotation = [number, number, number];
export type Vec3 = [number, number, number];
export type Quaternion = [number, number, number, number];

export interface DragState {
  isDragging: boolean;
  v0: Vec3 | null;
  q0: Quaternion | null;
  r0: Rotation | null;
}

// ─── Globe Mode ───────────────────────────────────────────────────────────────

// mode="default"     — plain globe with optional static markers
// mode="live-attack" — animated attack arcs from origins to a destination
export type GlobeMode = "default" | "live-attack";

// ─── Color Scheme ─────────────────────────────────────────────────────────────

export interface GlobeColorScheme {
  /** Radial gradient center color of the ocean (default: "#1a2f4a") */
  seaFrom?: string;
  /** Radial gradient edge color of the ocean (default: "#0a1628") */
  seaTo?: string;
  /** Base fill color of land masses (default: "#1d4ed8") */
  land?: string;
}

// ─── Markers ──────────────────────────────────────────────────────────────────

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

export interface HoveredMarkerInfo {
  label?: string;
  threatLevel?: ThreatLevel;
  attackCount?: number;
  isDestination?: boolean;
  /** Relative to the container element (px) */
  x: number;
  y: number;
}

// ─── Component Props ──────────────────────────────────────────────────────────

export interface InteractiveGlobeProps {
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

// ─── Internal Types ───────────────────────────────────────────────────────────

export interface ArcGeoData {
  interpolate: (t: number) => [number, number];
  gcPoints: Array<[number, number]>;
}

export interface Splash {
  x: number;
  y: number;
  startTime: number;
  color: string;
}

export type LabelBBox = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
};
