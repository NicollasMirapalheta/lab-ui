import type { LabelBBox } from "../../types";

/**
 * Truncates text with ellipsis if it exceeds maxWidth.
 * 
 * @param ctx Canvas 2D context
 * @param text Text to truncate
 * @param maxWidth Maximum width in pixels
 * @returns Truncated text with ellipsis if needed
 */
export function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) {
    return text;
  }

  let truncated = text;
  while (truncated.length > 1 && ctx.measureText(truncated + "\u2026").width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return truncated + "\u2026";
}

/**
 * Draws a label with a rounded semi-transparent background pill.
 * Returns false if the label would collide with existing bounding boxes.
 * 
 * @param ctx Canvas 2D context
 * @param rawText Text to display
 * @param x X coordinate (left edge of text)
 * @param y Y coordinate (baseline of text)
 * @param color Text color
 * @param bboxes Array of existing label bounding boxes for collision detection
 * @param maxLabelWidth Maximum width before truncation (default: 120)
 * @returns true if label was drawn, false if collision detected
 */
export function drawLabelWithBg(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  x: number,
  y: number,
  color: string,
  bboxes: LabelBBox[],
  maxLabelWidth = 120,
): boolean {
  // Truncate with ellipsis if text is too wide
  const text = truncateText(ctx, rawText, maxLabelWidth);
  
  const PAD_X = 4;
  const PAD_Y = 2;
  const RADIUS = 3;
  const metrics = ctx.measureText(text);
  const w = metrics.width + PAD_X * 2;
  const h = 14;
  const rx = x - PAD_X;
  const ry = y - h + PAD_Y;
  
  const box: LabelBBox = { x1: rx, y1: ry, x2: rx + w, y2: ry + h };
  
  // Check for collisions
  if (bboxes.some((b) => box.x1 < b.x2 && box.x2 > b.x1 && box.y1 < b.y2 && box.y2 > b.y1)) {
    return false;
  }
  
  bboxes.push(box);
  
  // Draw background pill
  ctx.fillStyle = "rgba(8,15,30,0.65)";
  ctx.beginPath();
  ctx.roundRect(rx, ry, w, h, RADIUS);
  ctx.fill();
  
  // Draw text
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  
  return true;
}

/**
 * Tries to place a label around a marker center without colliding.
 * Attempts 4 quadrants: bottom-right → bottom-left → top-right → top-left.
 * 
 * @param ctx Canvas 2D context
 * @param rawText Text to display
 * @param mx Marker center X coordinate
 * @param my Marker center Y coordinate
 * @param color Text color
 * @param bboxes Array of existing label bounding boxes for collision detection
 * @returns true if label was successfully placed, false if all positions collide
 */
export function drawLabelAutoPlace(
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
  const text = truncateText(ctx, rawText, 120);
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
    if (drawLabelWithBg(ctx, rawText, mx + dx, my + dy, color, bboxes)) {
      return true;
    }
  }
  
  return false;
}
