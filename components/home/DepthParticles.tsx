'use client';

import { useEffect, useRef } from 'react';
import type { MotionValue } from 'motion/react';

/** Debu cahaya dalam ruang 3D yang terus melaju ke arah kamera */
export function DepthParticles({ px, py }: { px: MotionValue<number>; py: MotionValue<number> }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const count = window.innerWidth < 768 ? 70 : 170;
    const spawn = () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() * 0.9 + 0.1 });
    const dots = Array.from({ length: count }, spawn);
    let w = 0;
    let h = 0;
    let frame = 0;
    let last = performance.now();

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * ratio;
      canvas.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const draw = (now: number) => {
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        d.z -= dt * 0.09;
        if (d.z < 0.08) Object.assign(d, spawn(), { z: 1 });
        const x = w / 2 + ((d.x - px.get() * 0.5) / d.z) * w * 0.28;
        const y = h / 2 + ((d.y - py.get() * 0.4) / d.z) * h * 0.28;
        const alpha = Math.min(1, (1 - d.z) * 1.4) * 0.55;
        ctx.fillStyle = `rgba(255, 226, 214, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, Math.min(3.2, 0.5 / d.z), 0, Math.PI * 2);
        ctx.fill();
      }
      frame = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, [px, py]);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[25] h-full w-full" />;
}
