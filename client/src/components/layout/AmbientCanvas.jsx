import { useEffect, useRef } from 'react';

export default function AmbientCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const bubbleCount = 30;
    const bubbles = Array.from({ length: bubbleCount }, (_, idx) => {
      const large = idx % 3 === 0;
      const radius = large ? Math.random() * 28 + 20 : Math.random() * 13 + 6;
      return {
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        radius,
        vx: (Math.random() - 0.5) * 0.28,
        vy: -(Math.random() * 0.36 + 0.14),
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: Math.random() * 0.015 + 0.008,
        alpha: large ? Math.random() * 0.18 + 0.34 : Math.random() * 0.2 + 0.4,
      };
    });

    const drawBubble = (b) => {
      const { x, y, radius, alpha } = b;
      ctx.save();
      ctx.globalAlpha = alpha;

      // Translucent satin cream bubble interior
      const grad = ctx.createRadialGradient(
        x - radius * 0.32,
        y - radius * 0.32,
        radius * 0.08,
        x,
        y,
        radius
      );
      grad.addColorStop(0, 'rgba(255, 253, 248, 0.85)');
      grad.addColorStop(0.5, 'rgba(235, 215, 182, 0.58)');
      grad.addColorStop(0.85, 'rgba(212, 180, 130, 0.46)');
      grad.addColorStop(1, 'rgba(186, 146, 88, 0.38)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();

      // Delicate cream-champagne glass rim
      ctx.lineWidth = Math.max(1, radius * 0.045);
      ctx.strokeStyle = 'rgba(184, 144, 84, 0.50)';
      ctx.stroke();

      // Soft specular pearl highlight on top-left
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.ellipse(
        x - radius * 0.34,
        y - radius * 0.34,
        radius * 0.22,
        radius * 0.12,
        -Math.PI / 4,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.restore();
    };

    if (prefersReducedMotion) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      bubbles.forEach(drawBubble);
      return () => window.removeEventListener('resize', resize);
    }

    let rafId = 0;
    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const b of bubbles) {
        b.wobblePhase += b.wobbleSpeed;
        b.x += b.vx + Math.sin(b.wobblePhase) * 0.18;
        b.y += b.vy;

        if (b.y < -b.radius * 2) {
          b.y = canvas.height + b.radius * 2;
          b.x = Math.random() * canvas.width;
        }
        if (b.x < -b.radius * 2) b.x = canvas.width + b.radius;
        if (b.x > canvas.width + b.radius * 2) b.x = -b.radius;

        drawBubble(b);
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas id="ambient-canvas" ref={canvasRef} />;
}
