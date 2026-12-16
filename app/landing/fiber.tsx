"use client";

import { useEffect, useRef } from "react";

// Design coordinates keep the crossings below the headline and the wallet.
function strand(t: number, offset: number, end: boolean) {
  const curve = new Path2D();
  const a = Math.sin(t + offset) * 10;
  const b = Math.cos(t * .77 - offset) * 12;
  const s = offset * 31;
  if (end) {
    curve.moveTo(-650, 165);
    curve.bezierCurveTo(-200, 40, -125, 90, 32, 117 + s);
    curve.bezierCurveTo(143, 113 + s, 159, 167 + b - s, 306, 148 + s * .3);
    curve.bezierCurveTo(420, 142, 360, 95 + a + s, 530, 115 + a);
    curve.bezierCurveTo(620, 135, 680, 2 + s, 840, 66);
  } else {
    curve.moveTo(-700, 110);
    curve.bezierCurveTo(-350, 158, -120, 26 + s, 0, 116 + s);
    curve.bezierCurveTo(180, 222 + b + s, 210, 130 + a - 2*s, 348, 144 - s);
    curve.bezierCurveTo(430, 148 - s, 495, 183 + a + s, 582, 154 + a);
    curve.bezierCurveTo(705, 112 + s * 2, 754, 233 + b - s, 865, 126 + b - s * 2);
    curve.bezierCurveTo(1000, 10 - s * 3, 1080, 76, 1650, 172);
  }
  return curve;
}

function paint(ctx: CanvasRenderingContext2D, t: number, end: boolean) {
  const { width, height } = ctx.canvas;
  ctx.clearRect(0, 0, width, height);
  // Fit the drawing to the central content but let the light reach the viewport edges.
  const scale = height / 220;
  ctx.save();
  ctx.translate((width - 948 * scale) / 2, 0);
  ctx.scale(scale, scale);
  ctx.globalCompositeOperation = "lighter";

  const spectrum = ctx.createLinearGradient(0, 0, 948, 0);
  ["#036ef0","#00eeff","#02b7ff","#075dff","#00eaff","#007eff","#04eaff"]
    .forEach((color, i) => spectrum.addColorStop(i / 6, color));

  ctx.strokeStyle = spectrum;
  for (let i = -15; i <= 15; i++) {
    ctx.globalAlpha = .48 - Math.abs(i) * .018;
    ctx.lineWidth = .8;
    ctx.stroke(strand(t, i / 15, end));
  }

  const core = strand(t, .63 + .12 * Math.sin(t), end);
  const x = ((t * 132 + 780) % 1340) - 200;
  const light = ctx.createLinearGradient(x - 135, 0, x + 135, 0);
  light.addColorStop(0, "transparent");
  light.addColorStop(.5, "#b5ffff");
  light.addColorStop(1, "transparent");

  for (const [size, strength] of [[48,.045],[28,.08],[16,.13],[9,.24],[5,.36],[2,.94]]) {
    ctx.lineWidth = size;
    ctx.globalAlpha = strength;
    ctx.strokeStyle = spectrum;
    ctx.stroke(core);
    ctx.strokeStyle = light;
    ctx.stroke(core);
  }
  ctx.strokeStyle = "#c9ffff";
  ctx.lineWidth = 1.15;
  ctx.stroke(core);
  ctx.restore();
}

export function Fiber({ end = false }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let frame = 0;
    let last = 0;
    function tick(time: number) {
      if (time - last >= 1000 / 36) {
        paint(ctx!, time / 1300, end);
        last = time;
      }
      frame = requestAnimationFrame(tick);
    }
    function refresh() {
      cancelAnimationFrame(frame);
      if (!visible || document.hidden) return;
      const ratio = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      paint(ctx!, 0, end);
      if (!reduced.matches) frame = requestAnimationFrame(tick);
    }
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      refresh();
    });
    const resize = new ResizeObserver(refresh);
    view.observe(canvas);
    resize.observe(canvas);
    reduced.addEventListener("change", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      cancelAnimationFrame(frame);
      view.disconnect();
      resize.disconnect();
      reduced.removeEventListener("change", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [end]);

  return <canvas className="fiber pointer-events-none absolute" aria-hidden ref={ref} />;
}
