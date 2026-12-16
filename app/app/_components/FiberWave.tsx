"use client";

import { useEffect, useRef } from "react";
import type { WaveMood } from "../_lib/types";

interface FiberWaveProps {
  mode: "ambient" | "processing" | "emblem";
  mood?: WaveMood;
  calm?: boolean;
  className?: string;
}

const SPECTRUM_IDLE = [
  "#003896",
  "#00d4ff",
  "#0066ff",
  "#00b6ff",
  "#0efaff",
  "#0072ff",
  "#004099",
];

const SPECTRUM_SUCCESS = [
  "#00559c",
  "#12f2bc",
  "#00c2ff",
  "#38ffdb",
  "#00eaff",
  "#12f2bc",
  "#005c96",
];

export function FiberWave({
  mode,
  mood = "idle",
  calm = false,
  className = "",
}: FiberWaveProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ x: 0.5, active: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    let rafId = 0;
    let lastDraw = 0;

    const strandHalfCount = mode === "emblem" ? 5 : mode === "processing" ? 17 : 14;
    const stepX = mode === "emblem" ? 2 : 5;
    const targetFps = mode === "emblem" ? 30 : 48;

    function drawFrame(nowMs: number) {
      if (!canvas || !ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      if (w === 0 || h === 0) return;

      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      const isProcessing = mode === "processing" || mood === "processing";
      const isSuccess = mood === "success";
      const speed = isProcessing ? 0.0024 : mode === "emblem" ? 0.0014 : 0.00095;
      const t = nowMs * speed;

      const palette = isSuccess ? SPECTRUM_SUCCESS : SPECTRUM_IDLE;
      const gradient = ctx.createLinearGradient(0, 0, w, 0);
      palette.forEach((color, idx) =>
        gradient.addColorStop(idx / (palette.length - 1), color)
      );

      const midY = h * 0.52;
      const ampBase =
        mode === "emblem"
          ? h * 0.28
          : mode === "processing"
            ? h * 0.27
            : h * 0.26;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      // Subtle mouse-driven focal node on ambient waves
      const pointerPull = pointerRef.current.active ? pointerRef.current.x : 0.56;

      for (let i = -strandHalfCount; i <= strandHalfCount; i++) {
        const k = i / Math.max(strandHalfCount, 1);
        const isCore = i === 0;
        ctx.beginPath();

        for (let x = 0; x <= w; x += stepX) {
          const u = x / w;
          // Smooth tapering envelope at edges so strands dissolve gracefully
          const edgeEnvelope = Math.sin(u * Math.PI);
          const pinch =
            mode === "processing"
              ? 0.25 + 0.75 * Math.abs(Math.sin((u - 0.14) * Math.PI * 1.42))
              : 0.35 + 0.65 * Math.abs(Math.sin((u - 0.08) * Math.PI * 1.35));

          const primaryWave = Math.sin(
            u * Math.PI * (mode === "emblem" ? 2.4 : 3.2) +
              t * (isProcessing ? 1.55 : 1.0) +
              k * (mode === "processing" ? 2.35 : 2.1)
          );
          const harmonic = Math.cos(
            u * Math.PI * 5.1 - t * 0.85 + k * 1.7
          );
          const pointerLift =
            mode === "ambient" && pointerRef.current.active
              ? Math.exp(-Math.pow((u - pointerPull) * 5.2, 2)) *
                Math.sin(t * 2 + k * 2.5) *
                ampBase *
                0.22
              : 0;

          const spread =
            k * ampBase * (mode === "processing" ? 0.56 : 0.48) * pinch * edgeEnvelope;
          const y =
            midY +
            (primaryWave * ampBase * 0.72 + harmonic * ampBase * 0.24) *
              edgeEnvelope +
            spread +
            pointerLift;

          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        ctx.strokeStyle = gradient;
        ctx.lineWidth = isCore ? 1.9 * dpr : 0.82 * dpr;
        ctx.globalAlpha = isCore
          ? 0.96
          : (mode === "processing" ? 0.42 : 0.36) * (1 - Math.abs(k) * 0.62);
        ctx.stroke();

        // Luminous photonic flare sweeping along the core optical fiber
        if (isCore) {
          const flareX =
            mode === "processing"
              ? w * (0.52 + 0.08 * Math.sin(t * 1.4))
              : ((t * 140) % (w * 1.5)) - w * 0.25;
          const flareSpan = mode === "emblem" ? w * 0.42 : w * 0.24;
          const flareGrad = ctx.createLinearGradient(
            flareX - flareSpan,
            0,
            flareX + flareSpan,
            0
          );
          flareGrad.addColorStop(0, "transparent");
          flareGrad.addColorStop(0.5, isSuccess ? "#b5ffef" : "#d8ffff");
          flareGrad.addColorStop(1, "transparent");

          for (const [lw, alpha] of [
            [18 * dpr, 0.06],
            [9 * dpr, 0.14],
            [4.2 * dpr, 0.32],
            [1.6 * dpr, 0.92],
          ]) {
            ctx.lineWidth = mode === "emblem" ? lw * 0.48 : lw;
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = gradient;
            ctx.stroke();
            ctx.strokeStyle = flareGrad;
            ctx.stroke();
          }

          // Focal energy bloom at crossing node during processing & ambient modes
          if (mode !== "emblem") {
            const nodeX =
              mode === "processing"
                ? w * 0.58
                : w * (0.62 + 0.04 * Math.sin(t * 0.6));
            const nodeY = midY + Math.sin(t * 1.1) * (h * 0.04);
            const radius =
              (mode === "processing" ? 42 : 28) *
              dpr *
              (0.92 + 0.12 * Math.sin(t * 2.2));
            const bloom = ctx.createRadialGradient(
              nodeX,
              nodeY,
              0,
              nodeX,
              nodeY,
              radius
            );
            bloom.addColorStop(0, "rgba(224, 255, 255, 0.85)");
            bloom.addColorStop(0.32, "rgba(0, 234, 255, 0.36)");
            bloom.addColorStop(1, "rgba(0, 120, 255, 0)");
            ctx.globalAlpha = mode === "processing" ? 0.92 : 0.62;
            ctx.fillStyle = bloom;
            ctx.beginPath();
            ctx.arc(nodeX, nodeY, radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.restore();
    }

    function tick(now: number) {
      if (now - lastDraw >= 1000 / targetFps) {
        drawFrame(now);
        lastDraw = now;
      }
      rafId = requestAnimationFrame(tick);
    }

    function syncSizeAndStart() {
      if (!canvas) return;
      cancelAnimationFrame(rafId);
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);

      drawFrame(performance.now());
      if (visible && !document.hidden && !reducedMotion.matches && !calm) {
        rafId = requestAnimationFrame(tick);
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncSizeAndStart();
    });
    const resizeObserver = new ResizeObserver(syncSizeAndStart);

    observer.observe(canvas);
    resizeObserver.observe(canvas);
    reducedMotion.addEventListener("change", syncSizeAndStart);
    document.addEventListener("visibilitychange", syncSizeAndStart);

    syncSizeAndStart();

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      resizeObserver.disconnect();
      reducedMotion.removeEventListener("change", syncSizeAndStart);
      document.removeEventListener("visibilitychange", syncSizeAndStart);
    };
  }, [mode, mood, calm]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      onPointerMove={
        mode === "ambient"
          ? (e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              if (rect.width > 0) {
                pointerRef.current = {
                  x: (e.clientX - rect.left) / rect.width,
                  active: true,
                };
              }
            }
          : undefined
      }
      onPointerLeave={
        mode === "ambient"
          ? () => {
              pointerRef.current.active = false;
            }
          : undefined
      }
      style={{ display: "block", width: "100%", height: "100%" }}
    />
  );
}
