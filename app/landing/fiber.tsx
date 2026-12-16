"use client";

import { useEffect, useRef } from "react";

// Design coordinates keep the crossings below the headline and the wallet.
function strand(t: number, offset: number, end: boolean) {
  const curve = new Path2D();
  const a = Math.sin(t + offset) * 10;
  const b = Math.cos(t * .77 - offset) * 12;
  // Each anchor carries a tangent shared by its incoming and outgoing segments.
  const s = offset;
  const anchors = end ? [
    [-700, 120, .01], [40, 112 - 21*s, .05*s], [260, 135 + a + 10*s, -.04],
    [338, 138 - 9*s, -.18], [441, 98 + b - 12*s, 0], [530, 100 + a, -.2],
    [730, 52, 0],
  ] : [
    [-700, 130, 0], [-65, 120 - 23*s, .08],
    [155, 164 + 13*s + a, -.05], [345, 152 - 33*s + b, 0],
    [575, 154 + a, -.12 - .14*s], [768, 163 + 26*s + b, -.02],
    [984, 81 - 42*s, -.17], [1650, 120, 0],
  ];
  curve.moveTo(anchors[0][0], anchors[0][1]);
  for (let i = 1; i < anchors.length; i++) {
    const [x0, y0, slope0] = anchors[i-1];
    const [x1, y1, slope1] = anchors[i];
    const arm = (x1 - x0) * .39;
    curve.bezierCurveTo(x0 + arm, y0 + arm*slope0, x1 - arm, y1 - arm*slope1, x1, y1);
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
    ctx.globalAlpha = .65 - Math.abs(i) * .022;
    ctx.lineWidth = .72;
    ctx.stroke(strand(t, i / 15, end));
  }

  const core = strand(t, .77 + .12 * Math.sin(t), end);
  const x = ((t * 132 + 780) % 1340) - 200;
  const light = ctx.createLinearGradient(x - 135, 0, x + 135, 0);
  light.addColorStop(0, "transparent");
  light.addColorStop(.5, "#b5ffff");
  light.addColorStop(1, "transparent");

  for (const [size, strength] of [[44,.018],[35,.025],[28,.04],[22,.06],[16,.095],[12,.13],[8,.24],[5,.44],[3,.92]]) {
    ctx.lineWidth = size;
    ctx.globalAlpha = strength;
    ctx.strokeStyle = spectrum;
    ctx.stroke(core);
    ctx.strokeStyle = light;
    ctx.stroke(core);
  }
  // The brightest point travels with the signal along the central crossing.
  const crossing = end ? 338 : 575;
  const distance = Math.abs(x - crossing);
  const spark = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  spark.addColorStop(0, "#fff");
  spark.addColorStop(.22, "#00baffbb");
  spark.addColorStop(1, "transparent");
  ctx.save();
  ctx.globalAlpha = .4 + .6 * Math.exp(-distance / 70);
  const center = end ? 131 : 154 + 10 * Math.sin(t + .8);
  ctx.translate(crossing, center);
  ctx.scale(65, 27);
  ctx.fillStyle = spark;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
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
      if (time - last >= 1000 / 60) {
        paint(ctx!, time / 1650, end);
        last = time;
      }
      frame = requestAnimationFrame(tick);
    }
    function refresh() {
      cancelAnimationFrame(frame);
      if (document.hidden) return;
      const ratio = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      paint(ctx!, 0, end);
      if (visible && !reduced.matches) frame = requestAnimationFrame(tick);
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
