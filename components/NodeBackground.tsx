'use client';

import React, { useEffect, useRef, useState } from 'react';

/**
 * NodeBackground — cursor-reactive antler-node field.
 *
 * ONE canvas per page, ever. Fully pauses:
 *  - Offscreen (IntersectionObserver threshold:0)
 *  - Tab hidden (document.visibilitychange)
 *  - prefers-reduced-motion
 *  - navigator.connection.saveData
 *  - navigator.deviceMemory < 4
 *  - touch devices below md (768px)
 */
export default function NodeBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [shouldAnimate, setShouldAnimate] = useState(false);

  // Determine whether to enable animation at all.
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const saveData = (navigator as any).connection?.saveData === true;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const lowMemory = typeof (navigator as any).deviceMemory === 'number' && (navigator as any).deviceMemory < 4;
    const touchSmall = window.matchMedia('(max-width: 767px) and (pointer: coarse)').matches;

    if (!reduceMotion && !saveData && !lowMemory && !touchSmall) {
      queueMicrotask(() => setShouldAnimate(true));
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let running = false;

    type Node = { x: number; y: number; vx: number; vy: number };
    let nodes: Node[] = [];
    let w = 0;
    let h = 0;
    const mouse = { x: -999, y: -999 };

    function resize() {
      const el = canvas!.parentElement;
      if (!el) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const r = el.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas!.width = w * dpr;
      canvas!.height = h * dpr;
      canvas!.style.width = `${w}px`;
      canvas!.style.height = `${h}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(70, Math.floor((w * h) / 16000));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
      }));
    }

    function draw() {
      if (!running || !ctx) return;
      ctx.clearRect(0, 0, w, h);

      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;

        const dx = n.x - mouse.x;
        const dy = n.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        const near = dist < 150;

        ctx.beginPath();
        ctx.arc(n.x, n.y, near ? 2.4 : 1.5, 0, Math.PI * 2);
        ctx.fillStyle = near
          ? `rgba(92,147,255,${1 - dist / 150})`
          : 'rgba(150,147,139,0.50)';
        ctx.fill();
      }

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 120) {
            const mMid = Math.hypot((a.x + b.x) / 2 - mouse.x, (a.y + b.y) / 2 - mouse.y);
            const glow = mMid < 160;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = glow
              ? `rgba(92,147,255,${0.35 * (1 - d / 120)})`
              : `rgba(150,147,139,${0.13 * (1 - d / 120)})`;
            ctx.lineWidth = glow ? 1 : 0.6;
            ctx.stroke();
          }
        }
      }

      raf = requestAnimationFrame(draw);
    }

    function start() {
      if (running) return;
      running = true;
      draw();
    }

    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    if (!shouldAnimate) {
      // Static fallback: draw one still frame
      resize();
      ctx.clearRect(0, 0, w, h);
      for (const n of nodes) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(150,147,139,0.35)';
        ctx.fill();
      }
      return;
    }

    resize();
    start();

    const onResize = () => { cancelAnimationFrame(raf); resize(); if (running) draw(); };
    const onMouse = (e: MouseEvent) => {
      const r = canvas!.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    const onVisibility = () => {
      if (document.hidden) stop();
      else if (running === false) start();
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) start();
        else stop();
      },
      { threshold: 0 }
    );

    observer.observe(canvas!.parentElement!);
    window.addEventListener('resize', onResize);
    window.addEventListener('mousemove', onMouse);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stop();
      observer.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mousemove', onMouse);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [shouldAnimate]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ opacity: 0.9 }}
    />
  );
}
