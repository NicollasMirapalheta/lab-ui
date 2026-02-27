'use client';

/* eslint-disable prefer-const, @typescript-eslint/no-unused-vars */
import { motion } from 'framer-motion';
import { useEffect, useRef } from 'react';

interface Point3D {
  x: number;
  y: number;
  z: number;
  lat: number;
  lon: number;
}

export function DataGlobe() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotationRef = useRef({ x: 0, y: 0 });
  const targetRotationRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const x = (e.clientX - rect.left - rect.width / 2) / rect.width;
      const y = (e.clientY - rect.top - rect.height / 2) / rect.height;

      targetRotationRef.current = {
        x: y * 0.5,
        y: x * 0.5,
      };
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrame: number;
    let isActive = true;

    const setupCanvas = () => {
      if (!isActive) return;

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();

      if (rect.width === 0 || rect.height === 0) {
        requestAnimationFrame(setupCanvas);
        return;
      }

      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const radius = Math.min(rect.width, rect.height) * 0.45;

      const generatePoints = (): Point3D[] => {
        const points: Point3D[] = [];
        const numLat = 25;
        const numLon = 50;

        for (let i = 0; i < numLat; i++) {
          for (let j = 0; j < numLon; j++) {
            const lat = (i / numLat) * Math.PI;
            const lon = (j / numLon) * Math.PI * 2;

            const continentMask =
              (Math.sin(lon * 2) * Math.cos(lat * 1.5) > 0.3) ||
              (Math.sin(lon * 3 + Math.PI) * Math.cos(lat * 2) > 0.4) ||
              (Math.sin(lon * 1.5 + Math.PI / 2) * Math.cos(lat * 1.8) > 0.45);

            if (continentMask && Math.random() > 0.3) {
              const x = radius * Math.sin(lat) * Math.cos(lon);
              const y = radius * Math.sin(lat) * Math.sin(lon);
              const z = radius * Math.cos(lat);
              points.push({ x, y, z, lat, lon });
            }
          }
        }
        return points;
      };

      const points = generatePoints();

      let time = 0;

      const animate = () => {
        if (!isActive) return;

        time += 0.005;

        rotationRef.current.x += (targetRotationRef.current.x - rotationRef.current.x) * 0.05;
        rotationRef.current.y += (targetRotationRef.current.y - rotationRef.current.y) * 0.05;

        const rotX = rotationRef.current.x + time * 0.3;
        const rotY = rotationRef.current.y + time * 0.2;

        ctx.clearRect(0, 0, rect.width, rect.height);

        ctx.strokeStyle = 'rgba(220, 38, 38, 0.15)';
        ctx.lineWidth = 0.5;

        for (let i = 0; i < points.length; i++) {
          const p1 = points[i];

          let x1 = p1.x;
          let y1 = p1.y * Math.cos(rotX) - p1.z * Math.sin(rotX);
          let z1 = p1.y * Math.sin(rotX) + p1.z * Math.cos(rotX);

          const tempX1 = x1 * Math.cos(rotY) + z1 * Math.sin(rotY);
          z1 = -x1 * Math.sin(rotY) + z1 * Math.cos(rotY);
          x1 = tempX1;

          if (z1 > 0) continue;

          for (let j = i + 1; j < points.length; j++) {
            const p2 = points[j];

            const dx = p1.x - p2.x;
            const dy = p1.y - p2.y;
            const dz = p1.z - p2.z;
            const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

            if (distance < radius * 0.4) {
              let x2 = p2.x;
              let y2 = p2.y * Math.cos(rotX) - p2.z * Math.sin(rotX);
              let z2 = p2.y * Math.sin(rotX) + p2.z * Math.cos(rotX);

              const tempX2 = x2 * Math.cos(rotY) + z2 * Math.sin(rotY);
              z2 = -x2 * Math.sin(rotY) + z2 * Math.cos(rotY);
              x2 = tempX2;

              if (z2 > 0) continue;

              ctx.beginPath();
              ctx.moveTo(centerX + x1, centerY + y1);
              ctx.lineTo(centerX + x2, centerY + y2);
              ctx.stroke();
            }
          }
        }

        points.forEach((point) => {
          let x = point.x;
          let y = point.y * Math.cos(rotX) - point.z * Math.sin(rotX);
          let z = point.y * Math.sin(rotX) + point.z * Math.cos(rotX);

          const tempX = x * Math.cos(rotY) + z * Math.sin(rotY);
          z = -x * Math.sin(rotY) + z * Math.cos(rotY);
          x = tempX;

          if (z < 0) {
            const scale = 1 + z / radius * 0.3;
            const alpha = (z / radius + 1) * 0.5;

            const gradient = ctx.createRadialGradient(
              centerX + x, centerY + y, 0,
              centerX + x, centerY + y, 2 * scale
            );
            gradient.addColorStop(0, `rgba(220, 38, 38, ${alpha})`);
            gradient.addColorStop(1, `rgba(220, 38, 38, 0)`);

            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(centerX + x, centerY + y, 2 * scale, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        ctx.strokeStyle = 'rgba(220, 38, 38, 0.1)';
        ctx.lineWidth = 1;

        for (let lat = 0; lat <= Math.PI; lat += Math.PI / 6) {
          ctx.beginPath();
          let firstPoint = true;

          for (let lon = 0; lon <= Math.PI * 2; lon += 0.1) {
            let x = radius * Math.sin(lat) * Math.cos(lon);
            let y = radius * Math.sin(lat) * Math.sin(lon);
            let z = radius * Math.cos(lat);

            const y1 = y * Math.cos(rotX) - z * Math.sin(rotX);
            const z1 = y * Math.sin(rotX) + z * Math.cos(rotX);
            y = y1;
            z = z1;

            const x1 = x * Math.cos(rotY) + z * Math.sin(rotY);
            z = -x * Math.sin(rotY) + z * Math.cos(rotY);
            x = x1;

            if (z < 0) {
              if (firstPoint) {
                ctx.moveTo(centerX + x, centerY + y);
                firstPoint = false;
              } else {
                ctx.lineTo(centerX + x, centerY + y);
              }
            }
          }
          ctx.stroke();
        }

        for (let lon = 0; lon < Math.PI * 2; lon += Math.PI / 6) {
          ctx.beginPath();
          let firstPoint = true;

          for (let lat = 0; lat <= Math.PI; lat += 0.1) {
            let x = radius * Math.sin(lat) * Math.cos(lon);
            let y = radius * Math.sin(lat) * Math.sin(lon);
            let z = radius * Math.cos(lat);

            const y1 = y * Math.cos(rotX) - z * Math.sin(rotX);
            const z1 = y * Math.sin(rotX) + z * Math.cos(rotX);
            y = y1;
            z = z1;

            const x1 = x * Math.cos(rotY) + z * Math.sin(rotY);
            z = -x * Math.sin(rotY) + z * Math.cos(rotY);
            x = x1;

            if (z < 0) {
              if (firstPoint) {
                ctx.moveTo(centerX + x, centerY + y);
                firstPoint = false;
              } else {
                ctx.lineTo(centerX + x, centerY + y);
              }
            }
          }
          ctx.stroke();
        }

        animationFrame = requestAnimationFrame(animate);
      };

      animate();
    };

    setupCanvas();

    return () => {
      isActive = false;
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, []);

  return (
    <div className="relative w-225 h-225 mx-auto">
      {/* Glow effect */}
      <div className="absolute inset-0 flex items-center justify-center">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.2, 0.3, 0.2],
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="w-200 h-200 bg-linear-to-r from-red-500 to-red-600 rounded-full blur-3xl"
        />
      </div>

      {/* Canvas for globe */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ width: '100%', height: '100%' }}
      />

      {/* Network nodes in corners */}
      {[
        { top: '10%', left: '10%' },
        { top: '15%', right: '15%' },
        { bottom: '20%', left: '15%' },
        { bottom: '15%', right: '10%' },
      ].map((position, index) => (
        <motion.div
          key={index}
          style={position}
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.6, 0.3],
          }}
          transition={{
            duration: 2 + index * 0.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute w-2 h-2 bg-red-600 rounded-full"
        />
      ))}
    </div>
  );
}
