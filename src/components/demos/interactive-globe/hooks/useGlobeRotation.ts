import { useRef, useCallback } from "react";
import { easeCubicInOut } from "d3-ease";
import type { Rotation } from "../types";
import { ROTATE_SPEED_DEFAULT } from "../constants";

interface UseGlobeRotationOptions {
  rotationRef: React.MutableRefObject<Rotation>;
  autoRotate: boolean;
  waypoints: Rotation[];
  waypointPauseMs: number;
}

/**
 * Hook that manages automatic globe rotation with waypoint interpolation and easing.
 * 
 * @returns Object containing rotation state and update function
 */
export function useGlobeRotation({
  rotationRef,
  autoRotate,
  waypoints,
  waypointPauseMs,
}: UseGlobeRotationOptions) {
  const waypointIdxRef = useRef(0);
  const pauseUntilRef = useRef(0);
  const waypointStartRef = useRef<Rotation>([0, -25, 0]);
  const waypointProgressRef = useRef(0);

  /**
   * Updates globe rotation for the current frame.
   * Should be called in the animation loop when not dragging and not in inertia mode.
   * 
   * @param time Current animation time (ms)
   * @param isDragging Whether user is currently dragging
   * @param isInertiaActive Whether inertia is active
   */
  const updateRotation = useCallback(
    (time: number, isDragging: boolean, isInertiaActive: boolean) => {
      if (isDragging || isInertiaActive || !autoRotate) return;

      if (waypoints.length > 0) {
        // Waypoint-based rotation with easing
        if (time >= pauseUntilRef.current) {
          const target = waypoints[waypointIdxRef.current][0];
          const targetY = waypoints[waypointIdxRef.current][1];
          const targetZ = waypoints[waypointIdxRef.current][2];
          const start = waypointStartRef.current[0];
          const startY = waypointStartRef.current[1];
          const startZ = waypointStartRef.current[2];
          const deltaX = ((target - start + 540) % 360) - 180;
          const deltaY = targetY - startY;
          const deltaZ = targetZ - startZ;

          // Advance normalized progress (~2s per waypoint at 60 fps)
          waypointProgressRef.current = Math.min(1, waypointProgressRef.current + 0.008);
          const eased = easeCubicInOut(waypointProgressRef.current);

          if (waypointProgressRef.current >= 1) {
            rotationRef.current = [target, targetY, targetZ];
            pauseUntilRef.current = time + waypointPauseMs;
            waypointStartRef.current = [...rotationRef.current] as Rotation;
            waypointProgressRef.current = 0;
            waypointIdxRef.current = (waypointIdxRef.current + 1) % waypoints.length;
          } else {
            rotationRef.current = [
              start + deltaX * eased,
              startY + deltaY * eased,
              startZ + deltaZ * eased,
            ];
          }
        }
      } else {
        // Continuous rotation
        rotationRef.current = [
          rotationRef.current[0] + ROTATE_SPEED_DEFAULT,
          rotationRef.current[1],
          rotationRef.current[2],
        ];
      }
    },
    [rotationRef, autoRotate, waypoints, waypointPauseMs],
  );

  return {
    waypointStartRef,
    waypointProgressRef,
    updateRotation,
  };
}
