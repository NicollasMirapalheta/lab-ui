"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import * as d3geo from "d3-geo";
import * as topojson from "topojson-client";
import type { GeoPermissibleObjects } from "d3-geo";
import { getWorldAtlas, type WorldAtlas } from "@/lib/worldAtlas";

// ─── Imports ──────────────────────────────────────────────────────────────────

import type { InteractiveGlobeProps, Rotation, LabelBBox, ArcGeoData, Splash } from "./types";
import { DEFAULT_DESTINATION, ARC_POINTS, SPLASH_DURATION } from "./constants";
import { buildProjection } from "./lib/geo";
import { drawDefaultMode } from "./lib/draw/drawDefault";
import { drawLiveAttackMode, drawAndPruneSplashes } from "./lib/draw/drawLiveAttack";
import { useGlobeInteraction } from "./hooks/useGlobeInteraction";
import { useGlobeRotation } from "./hooks/useGlobeRotation";
import { useGlobeZoom } from "./hooks/useGlobeZoom";
import { useGlobeHover } from "./hooks/useGlobeHover";
import { GlobeTooltip } from "./ui/GlobeTooltip";
import { GlobeLegend } from "./ui/GlobeLegend";
import { GlobeSpinner } from "./ui/GlobeSpinner";
import { isValidCoordinate } from "./lib/geo";

// ─── Component ────────────────────────────────────────────────────────────────

export function InteractiveGlobe({
  mode = "default",
  markers = [],
  attacks = [],
  destination = DEFAULT_DESTINATION,
  autoRotate = true,
  waypoints = [],
  waypointPauseMs = 0,
  colors,
  className = "",
}: InteractiveGlobeProps) {
  // ── Refs ──────────────────────────────────────────────────────────────────

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rotationRef = useRef<Rotation>([0, -25, 0]);
  const scaleRef = useRef(1);
  const worldRef = useRef<WorldAtlas | null>(null);

  // Cache refs for performance
  const landRef = useRef<GeoPermissibleObjects | null>(null);
  const bordersRef = useRef<GeoPermissibleObjects | null>(null);
  const graticuleRef = useRef<GeoPermissibleObjects | null>(null);
  const arcGeoDataRef = useRef<Map<string, ArcGeoData>>(new Map());

  // Splash effects
  const splashesRef = useRef<Splash[]>([]);
  const arcPrevTRef = useRef<number[]>([]);

  // Dirty flag for optimization
  const lastDrawnHashRef = useRef<string>("");

  // ── State ─────────────────────────────────────────────────────────────────

  const [isLoading, setIsLoading] = useState(true);

  // ── Hooks ─────────────────────────────────────────────────────────────────

  const rotation = useGlobeRotation({
    rotationRef,
    autoRotate,
    waypoints,
    waypointPauseMs,
  });

  const interaction = useGlobeInteraction({
    rotationRef,
    scaleRef,
    waypointStartRef: rotation.waypointStartRef,
    waypointProgressRef: rotation.waypointProgressRef,
  });

  useGlobeZoom({
    containerRef,
    canvasRef,
    rotationRef,
    scaleRef,
  });

  const { hoveredMarker, setHoveredMarker, handleHover } = useGlobeHover({
    canvasRef,
    containerRef,
    rotationRef,
    scaleRef,
    mode,
    markers,
    attacks,
    destination,
  });

  // ── Load World Atlas ──────────────────────────────────────────────────────

  useEffect(() => {
    getWorldAtlas()
      .then((atlas) => {
        worldRef.current = atlas;

        // Preprocess topojson features immediately after loading
        landRef.current = topojson.feature(atlas, atlas.objects.land);
        bordersRef.current = topojson.mesh(atlas, atlas.objects.countries, (a, b) => a !== b);
        graticuleRef.current = d3geo.geoGraticule()();

        setIsLoading(false);
      })
      .catch(() => {
        setIsLoading(false); // Stop spinner on error
      });
  }, []);

  // ── Precompute Arc Interpolations ─────────────────────────────────────────

  useEffect(() => {
    const newCache = new Map<string, ArcGeoData>();

    attacks.forEach((attack) => {
      if (!isValidCoordinate(attack.lat, attack.lon)) return;

      const key = `${attack.lat},${attack.lon}->${destination.lat},${destination.lon}`;

      const interpolate = d3geo.geoInterpolate(
        [attack.lon, attack.lat],
        [destination.lon, destination.lat],
      );

      const gcPoints: Array<[number, number]> = Array.from(
        { length: ARC_POINTS + 1 },
        (_, i) => interpolate(i / ARC_POINTS) as [number, number],
      );

      newCache.set(key, { interpolate, gcPoints });
    });

    arcGeoDataRef.current = newCache;
  }, [attacks, destination]);

  // ── Draw Function ─────────────────────────────────────────────────────────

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

      // ── Globe Background ──────────────────────────────────────────────────

      const c = colors;
      const seaFrom = c?.seaFrom ?? "#1f3a5f";
      const seaTo = c?.seaTo ?? "#0b1829";
      const landColor = c?.land ?? "#2563eb";

      ctx.beginPath();
      path({ type: "Sphere" });

      // Gradient center follows the rotation angle
      const angle = (rotationRef.current[0] * Math.PI) / 180;
      const offsetX = Math.cos(angle) * width * 0.12;
      const offsetY = Math.sin(angle * 0.5) * height * 0.08;
      const grad = ctx.createRadialGradient(
        width / 2 + offsetX,
        height / 2 - offsetY,
        0,
        width / 2,
        height / 2,
        Math.min(width, height) / 2 - 2,
      );
      grad.addColorStop(0, seaFrom);
      grad.addColorStop(1, seaTo);
      ctx.fillStyle = grad;
      ctx.fill();

      // ── Graticule ─────────────────────────────────────────────────────────

      const graticule = graticuleRef.current;
      if (graticule) {
        ctx.beginPath();
        path(graticule);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }

      // ── Land + Borders ────────────────────────────────────────────────────

      const land = landRef.current;
      const borders = bordersRef.current;
      if (land && borders) {
        ctx.beginPath();
        path(land);
        ctx.fillStyle = landColor;
        ctx.fill();

        ctx.beginPath();
        path(land);
        ctx.fillStyle = "rgba(59, 130, 246, 0.25)";
        ctx.fill();

        ctx.beginPath();
        path(borders);
        ctx.strokeStyle = "rgba(186, 230, 253, 0.4)";
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }

      // ── Sphere Outline ────────────────────────────────────────────────────

      ctx.beginPath();
      path({ type: "Sphere" });
      ctx.strokeStyle = "rgba(100, 150, 220, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const r = proj.rotate();
      const centerFacing: [number, number] = [-r[0], -r[1]];
      const labelBBoxes: LabelBBox[] = [];

      // ── Mode-Specific Rendering ───────────────────────────────────────────

      if (mode === "default") {
        drawDefaultMode(ctx, path, markers, centerFacing, labelBBoxes);
      } else if (mode === "live-attack") {
        arcPrevTRef.current = drawLiveAttackMode(
          ctx,
          path,
          attacks,
          destination,
          centerFacing,
          labelBBoxes,
          time,
          arcGeoDataRef.current,
          arcPrevTRef.current,
          splashesRef.current,
        );

        // Render and prune splashes
        splashesRef.current = drawAndPruneSplashes(ctx, time, splashesRef.current, SPLASH_DURATION);
      }
    },
    [mode, markers, attacks, destination, colors],
  );

  // ── Animation Loop ────────────────────────────────────────────────────────

  useEffect(() => {
    let frameId: number;

    const tick = (time: number) => {
      // Apply inertia decay
      interaction.applyInertia();

      // Update rotation if not dragging and not in inertia
      rotation.updateRotation(
        time,
        interaction.dragRef.current.isDragging,
        interaction.isInertiaActiveRef.current,
      );

      // Dirty flag: skip canvas redraw when in default static mode and nothing changed
      if (
        mode === "default" &&
        !autoRotate &&
        !interaction.dragRef.current.isDragging &&
        !interaction.isInertiaActiveRef.current
      ) {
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
  }, [draw, autoRotate, mode, interaction, rotation]);

  // ── Resize ────────────────────────────────────────────────────────────────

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

  // ── Event Listeners ───────────────────────────────────────────────────────

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const md = (e: MouseEvent) => interaction.handleDragStart(canvas, e.clientX, e.clientY);
    const mm = (e: MouseEvent) => {
      interaction.handleDragMove(canvas, e.clientX, e.clientY);
      handleHover(e.clientX, e.clientY);
    };
    const ml = () => setHoveredMarker(null);
    const ts = (e: TouchEvent) => {
      e.preventDefault();
      interaction.handleDragStart(canvas, e.touches[0].clientX, e.touches[0].clientY);
    };
    const tm = (e: TouchEvent) => {
      e.preventDefault();
      interaction.handleDragMove(canvas, e.touches[0].clientX, e.touches[0].clientY);
    };

    canvas.addEventListener("mousedown", md);
    window.addEventListener("mousemove", mm);
    window.addEventListener("mouseup", interaction.handleDragEnd);
    canvas.addEventListener("mouseleave", ml);
    canvas.addEventListener("touchstart", ts, { passive: false });
    canvas.addEventListener("touchmove", tm, { passive: false });
    canvas.addEventListener("touchend", interaction.handleDragEnd);

    return () => {
      canvas.removeEventListener("mousedown", md);
      window.removeEventListener("mousemove", mm);
      window.removeEventListener("mouseup", interaction.handleDragEnd);
      canvas.removeEventListener("mouseleave", ml);
      canvas.removeEventListener("touchstart", ts);
      canvas.removeEventListener("touchmove", tm);
      canvas.removeEventListener("touchend", interaction.handleDragEnd);
    };
  }, [interaction, handleHover, setHoveredMarker]);

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      className={`relative h-full w-full select-none overflow-hidden focus:outline-none ${className}`}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Globo 3D interativo mostrando ${
          mode === "live-attack" ? `${attacks.length} origens de ataque` : `${markers.length} marcadores`
        }`}
        className={`h-full w-full ${hoveredMarker ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"}`}
      />

      {isLoading && <GlobeSpinner />}

      {hoveredMarker && (hoveredMarker.label || hoveredMarker.threatLevel) && (
        <GlobeTooltip marker={hoveredMarker} />
      )}

      {mode === "live-attack" && !isLoading && <GlobeLegend />}
    </div>
  );
}
