import { useRef, useCallback } from "react";
import versor from "versor";
import type { Rotation, DragState, Vec3, Quaternion } from "../types";
import { INERTIA_DECAY, INERTIA_MIN_VELOCITY } from "../constants";
import { clientToCanvas, buildProjection } from "../lib/geo";

interface UseGlobeInteractionOptions {
  rotationRef: React.MutableRefObject<Rotation>;
  scaleRef: React.MutableRefObject<number>;
  waypointStartRef: React.MutableRefObject<Rotation>;
  waypointProgressRef: React.MutableRefObject<number>;
}

/**
 * Hook that manages globe drag interaction with versor quaternion rotation and inertia.
 * 
 * @returns Object containing drag handlers and refs
 */
export function useGlobeInteraction({
  rotationRef,
  scaleRef,
  waypointStartRef,
  waypointProgressRef,
}: UseGlobeInteractionOptions) {
  const dragRef = useRef<DragState>({
    isDragging: false,
    v0: null,
    q0: null,
    r0: null,
  });

  const velocityRef = useRef<[number, number]>([0, 0]);
  const prevDragRef = useRef<{ x: number; y: number } | null>(null);
  const isInertiaActiveRef = useRef(false);

  const handleDragStart = useCallback(
    (canvas: HTMLCanvasElement, clientX: number, clientY: number) => {
      const proj = buildProjection(canvas.width, canvas.height, rotationRef.current, scaleRef.current);
      const spherical = proj.invert!(clientToCanvas(canvas, clientX, clientY));
      if (!spherical) return;

      // Stop any ongoing inertia or animation immediately
      isInertiaActiveRef.current = false;
      velocityRef.current = [0, 0];
      prevDragRef.current = null;

      const r0: Rotation = [...rotationRef.current] as Rotation;
      const v0: Vec3 = versor.cartesian(spherical);
      const q0: Quaternion = versor(r0);
      
      dragRef.current = { isDragging: true, v0, r0, q0 };
    },
    [rotationRef, scaleRef],
  );

  const handleDragMove = useCallback(
    (canvas: HTMLCanvasElement, clientX: number, clientY: number) => {
      const { isDragging, v0, q0, r0 } = dragRef.current;
      if (!isDragging || !v0 || !q0 || !r0) return;

      const [cx, cy] = clientToCanvas(canvas, clientX, clientY);
      const proj = buildProjection(canvas.width, canvas.height, r0, scaleRef.current);
      const spherical = proj.invert!([cx, cy]);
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
    [rotationRef, scaleRef],
  );

  const handleDragEnd = useCallback(() => {
    dragRef.current = { isDragging: false, v0: null, q0: null, r0: null };
    prevDragRef.current = null;

    // Activate inertia in the main tick loop
    if (Math.abs(velocityRef.current[0]) > INERTIA_MIN_VELOCITY || Math.abs(velocityRef.current[1]) > INERTIA_MIN_VELOCITY) {
      isInertiaActiveRef.current = true;
    } else {
      // No inertia: safe to reset waypoint immediately
      waypointStartRef.current = [...rotationRef.current] as Rotation;
      waypointProgressRef.current = 0;
    }
  }, [rotationRef, waypointStartRef, waypointProgressRef]);

  /**
   * Applies inertia decay to rotation. Should be called in the animation loop.
   */
  const applyInertia = useCallback(() => {
    if (isInertiaActiveRef.current && !dragRef.current.isDragging) {
      const [vx, vy] = velocityRef.current;
      if (Math.abs(vx) < INERTIA_MIN_VELOCITY && Math.abs(vy) < INERTIA_MIN_VELOCITY) {
        isInertiaActiveRef.current = false;
        velocityRef.current = [0, 0];
        // Reset waypoint start from the exact position where inertia stopped
        waypointStartRef.current = [...rotationRef.current] as Rotation;
        waypointProgressRef.current = 0;
      } else {
        rotationRef.current = [
          rotationRef.current[0] + vx,
          Math.max(-60, Math.min(60, rotationRef.current[1] + vy)),
          rotationRef.current[2],
        ];
        velocityRef.current = [vx * INERTIA_DECAY, vy * INERTIA_DECAY];
      }
    }
  }, [rotationRef, waypointStartRef, waypointProgressRef]);

  return {
    dragRef,
    velocityRef,
    isInertiaActiveRef,
    handleDragStart,
    handleDragMove,
    handleDragEnd,
    applyInertia,
  };
}
