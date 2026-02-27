import type { ThreatLevel, AttackDestination, Rotation } from "./types";

// ─── Threat Colors ────────────────────────────────────────────────────────────

export const THREAT_COLORS: Record<ThreatLevel, string> = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#eab308",
  low: "#22c55e",
};

// ─── Arc Configuration ────────────────────────────────────────────────────────

export const ARC_POINTS = 80;

// ─── Default Values ───────────────────────────────────────────────────────────

export const DEFAULT_DESTINATION: AttackDestination = {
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

export const ROTATE_SPEED_DEFAULT = 0.12;

// ─── Hit Detection ────────────────────────────────────────────────────────────

export const HIT_RADIUS = 14;

// ─── Splash Configuration ─────────────────────────────────────────────────────

export const SPLASH_DURATION = 400;
export const SPLASH_TRIGGER_THRESHOLD = 0.95;

// ─── Keyboard Navigation ──────────────────────────────────────────────────────

export const ROTATE_STEP = 5;
export const ZOOM_STEP = 0.1;

// ─── Inertia Configuration ────────────────────────────────────────────────────

export const INERTIA_DECAY = 0.92;
export const INERTIA_MIN_VELOCITY = 0.01;

// ─── Arc Animation ────────────────────────────────────────────────────────────

export const ARC_SPEED = 0.00025;
export const ARC_TRAIL_LENGTH = 10;
