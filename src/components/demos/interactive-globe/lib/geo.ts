import * as d3geo from "d3-geo";
import type { Rotation } from "../types";

/**
 * Checks if a coordinate is valid (within bounds).
 */
export function isValidCoordinate(lat: number, lon: number): boolean {
  return lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
}

/**
 * Checks if a point is visible on the current hemisphere of the globe.
 * 
 * @param lon Longitude of the point
 * @param lat Latitude of the point
 * @param centerFacing Center coordinates of the visible hemisphere [lon, lat]
 * @returns true if the point is visible (great-circle distance < 90°)
 */
export function isVisible(
  lon: number,
  lat: number,
  centerFacing: [number, number],
): boolean {
  return d3geo.geoDistance([lon, lat], centerFacing) < Math.PI / 2;
}

/**
 * Calculates the radius of a marker based on attack count using a logarithmic scale.
 * 
 * @param attackCount Number of attacks (default: 1)
 * @returns Radius in pixels, capped at 10px
 */
export function getMarkerRadius(attackCount: number = 1): number {
  return Math.min(3.5 + Math.log(attackCount + 1) * 1.5, 10);
}

/**
 * Builds a D3 orthographic projection for the globe.
 * 
 * @param width Canvas width
 * @param height Canvas height
 * @param rotation Current rotation [lambda, phi, gamma]
 * @param scale Scale multiplier (default: 1)
 * @returns Configured D3 projection
 */
export function buildProjection(
  width: number,
  height: number,
  rotation: Rotation,
  scale = 1,
) {
  return d3geo
    .geoOrthographic()
    .scale((Math.min(width, height) / 2 - 2) * scale)
    .translate([width / 2, height / 2])
    .clipAngle(90)
    .rotate(rotation);
}

/**
 * Converts client coordinates to canvas coordinates, accounting for DPI scaling.
 * 
 * @param canvas The canvas element
 * @param clientX Client X coordinate
 * @param clientY Client Y coordinate
 * @returns Tuple of [canvasX, canvasY]
 */
export function clientToCanvas(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
): [number, number] {
  const rect = canvas.getBoundingClientRect();
  return [
    (clientX - rect.left) * (canvas.width / rect.width),
    (clientY - rect.top) * (canvas.height / rect.height),
  ];
}
