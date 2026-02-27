import { useEffect } from "react";
import type { Rotation } from "../types";
import { ROTATE_STEP, ZOOM_STEP } from "../constants";

interface UseGlobeZoomOptions {
  containerRef: React.RefObject<HTMLDivElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  rotationRef: React.MutableRefObject<Rotation>;
  scaleRef: React.MutableRefObject<number>;
}

/**
 * Hook that manages globe zoom via mouse wheel and keyboard.
 * 
 * Sets up event listeners for:
 * - Mouse wheel: Zoom in/out
 * - Keyboard: Arrow keys for rotation, +/- for zoom
 */
export function useGlobeZoom({
  containerRef,
  canvasRef,
  rotationRef,
  scaleRef,
}: UseGlobeZoomOptions) {
  // Mouse wheel zoom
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
  }, [canvasRef, scaleRef]);

  // Keyboard navigation
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowLeft":
          e.preventDefault();
          rotationRef.current = [
            rotationRef.current[0] - ROTATE_STEP,
            rotationRef.current[1],
            rotationRef.current[2],
          ];
          break;
        case "ArrowRight":
          e.preventDefault();
          rotationRef.current = [
            rotationRef.current[0] + ROTATE_STEP,
            rotationRef.current[1],
            rotationRef.current[2],
          ];
          break;
        case "ArrowUp":
          e.preventDefault();
          rotationRef.current = [
            rotationRef.current[0],
            Math.max(-60, rotationRef.current[1] - ROTATE_STEP),
            rotationRef.current[2],
          ];
          break;
        case "ArrowDown":
          e.preventDefault();
          rotationRef.current = [
            rotationRef.current[0],
            Math.min(60, rotationRef.current[1] + ROTATE_STEP),
            rotationRef.current[2],
          ];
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
  }, [containerRef, rotationRef, scaleRef]);
}
