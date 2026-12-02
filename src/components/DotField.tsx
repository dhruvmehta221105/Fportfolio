import { useEffect, useRef, memo } from 'react';
import './DotField.css';

const TWO_PI = Math.PI * 2;

interface Dot {
  ax: number;
  ay: number;
  sx: number;
  sy: number;
  vx: number;
  vy: number;
  x: number;
  y: number;
}

interface GridBox {
  c0: number;
  c1: number;
  r0: number;
  r1: number;
}

interface DotFieldProps extends React.HTMLAttributes<HTMLDivElement> {
  dotRadius?: number;
  dotSpacing?: number;
  cursorRadius?: number;
  cursorForce?: number;
  bulgeOnly?: boolean;
  bulgeStrength?: number;
  glowRadius?: number;
  sparkle?: boolean;
  waveAmplitude?: number;
  gradientFrom?: string;
  gradientTo?: string;
  glowColor?: string;
}

const DotField = memo(({
  dotRadius = 1.8,
  dotSpacing = 16,
  cursorRadius = 400,
  cursorForce = 0.1,
  bulgeOnly = true,
  bulgeStrength = 60,
  glowRadius = 160,
  sparkle: _sparkle = false,
  waveAmplitude = 0,
  gradientFrom = 'rgba(11, 11, 12, 0.35)',
  gradientTo = 'rgba(11, 11, 12, 0.20)',
  glowColor = 'rgba(0, 0, 0, 0.04)',
  ...rest
}: DotFieldProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const dotsRef = useRef<Dot[]>([]);
  const mouseRef = useRef({ x: -9999, y: -9999, speed: 0 });
  const rafRef = useRef<number | null>(null);
  const sizeRef = useRef({ w: 0, h: 0, left: 0, top: 0 });
  const gridRef = useRef({ cols: 0, rows: 0, step: 18, padX: 0, padY: 0 });
  const glowOpacity = useRef(0);
  const engagement = useRef(0);
  const isVisibleRef = useRef(false);
  const idleFramesRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    const glowEl = glowRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const staticCanvas = document.createElement('canvas');
    const staticCtx = staticCanvas.getContext('2d', { alpha: true });

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let resizeTimer: number;
    let cachedGrad: CanvasGradient | null = null;
    let prevDirtyBox: GridBox | null = null;
    let needsFullRedraw = true;

    function buildDots(w: number, h: number) {
      const step = dotRadius + dotSpacing;
      const cols = Math.floor(w / step);
      const rows = Math.floor(h / step);
      const padX = (w % step) / 2;
      const padY = (h % step) / 2;
      const dots = new Array<Dot>(rows * cols);
      let idx = 0;

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const ax = padX + col * step + step / 2;
          const ay = padY + row * step + step / 2;
          dots[idx++] = { ax, ay, sx: ax, sy: ay, vx: 0, vy: 0, x: ax, y: ay };
        }
      }
      dotsRef.current = dots;
      gridRef.current = { cols, rows, step, padX, padY };

      if (staticCtx && cachedGrad) {
        staticCanvas.width = Math.round(w * dpr);
        staticCanvas.height = Math.round(h * dpr);
        staticCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        staticCtx.clearRect(0, 0, w, h);
        staticCtx.fillStyle = cachedGrad;
        const rad = dotRadius / 2;
        staticCtx.beginPath();
        for (let i = 0; i < dots.length; i++) {
          const d = dots[i];
          staticCtx.moveTo(d.ax + rad, d.ay);
          staticCtx.arc(d.ax, d.ay, rad, 0, TWO_PI);
        }
        staticCtx.fill();
      }
    }

    function updateBounds() {
      if (!container || !canvas || !ctx) return;
      const rect = container.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (w === 0 || h === 0) return;

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, gradientFrom);
      grad.addColorStop(1, gradientTo);
      cachedGrad = grad;

      sizeRef.current = {
        w,
        h,
        left: rect.left + window.scrollX,
        top: rect.top + window.scrollY,
      };

      buildDots(w, h);
      prevDirtyBox = null;
      needsFullRedraw = true;
      idleFramesRef.current = 0;
      if (isVisibleRef.current) {
        startLoop();
      } else if (staticCanvas.width > 0) {
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(staticCanvas, 0, 0, w, h);
        needsFullRedraw = false;
      }
    }

    function onMouseMove(e: MouseEvent) {
      if (!isVisibleRef.current) return;
      const { w, h, left, top } = sizeRef.current;
      if (w === 0 || h === 0) return;

      const relX = e.pageX - left;
      const relY = e.pageY - top;

      if (
        relX >= -100 &&
        relX <= w + 100 &&
        relY >= -100 &&
        relY <= h + 100
      ) {
        const dx = mouseRef.current.x - relX;
        const dy = mouseRef.current.y - relY;
        mouseRef.current.speed = Math.min(Math.sqrt(dx * dx + dy * dy), 30);
        mouseRef.current.x = relX;
        mouseRef.current.y = relY;
        idleFramesRef.current = 0;
        startLoop();
      } else if (mouseRef.current.x !== -9999) {
        mouseRef.current.x = -9999;
        mouseRef.current.y = -9999;
        mouseRef.current.speed = 0;
        idleFramesRef.current = 0;
        startLoop();
      }
    }

    function onMouseLeave() {
      if (mouseRef.current.x === -9999) return;
      mouseRef.current.x = -9999;
      mouseRef.current.y = -9999;
      mouseRef.current.speed = 0;
      idleFramesRef.current = 0;
      startLoop();
    }

    let frameCount = 0;

    function updateDot(
      d: Dot,
      m: { x: number; y: number; speed: number },
      eng: number,
      cr: number,
      crSq: number,
    ): boolean {
      let moved = false;

      if (eng > 0.01) {
        const dx = m.x - d.ax;
        const dy = m.y - d.ay;
        const distSq = dx * dx + dy * dy;

        if (distSq < crSq) {
          const dist = Math.sqrt(distSq) || 1;
          const invDist = 1 / dist;
          const dirX = dx * invDist;
          const dirY = dy * invDist;

          if (bulgeOnly) {
            const t = 1 - dist / cr;
            const push = t * t * bulgeStrength * eng;
            d.sx += (d.ax - dirX * push - d.sx) * 0.18;
            d.sy += (d.ay - dirY * push - d.sy) * 0.18;
          } else {
            const move = (400 * invDist) * (m.speed * cursorForce);
            d.vx -= dirX * move;
            d.vy -= dirY * move;
          }
          moved = true;
        } else if (bulgeOnly) {
          const diffX = d.ax - d.sx;
          const diffY = d.ay - d.sy;
          if (Math.abs(diffX) > 0.1 || Math.abs(diffY) > 0.1) {
            d.sx += diffX * 0.14;
            d.sy += diffY * 0.14;
            moved = true;
          } else {
            d.sx = d.ax;
            d.sy = d.ay;
          }
        }
      } else {
        const diffX = d.ax - d.sx;
        const diffY = d.ay - d.sy;
        if (Math.abs(diffX) > 0.1 || Math.abs(diffY) > 0.1) {
          d.sx += diffX * 0.14;
          d.sy += diffY * 0.14;
          moved = true;
        } else {
          d.sx = d.ax;
          d.sy = d.ay;
        }
      }

      if (!bulgeOnly) {
        d.vx *= 0.9;
        d.vy *= 0.9;
        d.x = d.ax + d.vx;
        d.y = d.ay + d.vy;
        d.sx += (d.x - d.sx) * 0.14;
        d.sy += (d.y - d.sy) * 0.14;
        if (Math.abs(d.vx) > 0.05 || Math.abs(d.vy) > 0.05) moved = true;
      }

      return moved;
    }

    function renderFrame() {
      if (!ctx || !isVisibleRef.current) {
        rafRef.current = null;
        return;
      }

      frameCount++;
      const dots = dotsRef.current;
      const m = mouseRef.current;
      const { w, h } = sizeRef.current;
      const { cols, rows, step, padX, padY } = gridRef.current;
      if (w === 0 || h === 0 || cols === 0 || rows === 0) {
        rafRef.current = null;
        return;
      }

      const targetEngagement = m.x !== -9999 ? 0.75 + Math.min(m.speed / 5, 0.25) : 0;
      engagement.current += (targetEngagement - engagement.current) * 0.12;
      if (engagement.current < 0.002) engagement.current = 0;
      const eng = engagement.current;

      glowOpacity.current += (eng - glowOpacity.current) * 0.12;
      if (glowOpacity.current < 0.002) glowOpacity.current = 0;

      if (glowEl) {
        if (glowOpacity.current > 0.01 && m.x !== -9999) {
          glowEl.style.transform = `translate3d(${(m.x - glowRadius).toFixed(1)}px, ${(m.y - glowRadius).toFixed(1)}px, 0)`;
          glowEl.style.opacity = glowOpacity.current.toFixed(3);
        } else if (glowEl.style.opacity !== '0') {
          glowEl.style.opacity = '0';
        }
      }

      if (!cachedGrad) {
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, gradientFrom);
        grad.addColorStop(1, gradientTo);
        cachedGrad = grad;
      }

      const cr = cursorRadius;
      const crSq = cr * cr;
      const rad = dotRadius / 2;
      let hasMovement = false;

      // Fast localized dirty-rect path when waveAmplitude is 0
      if (waveAmplitude === 0) {
        if (needsFullRedraw) {
          ctx.clearRect(0, 0, w, h);
          if (staticCanvas.width > 0) {
            ctx.drawImage(staticCanvas, 0, 0, w, h);
          }
          needsFullRedraw = false;
        }

        let curBox: GridBox | null = null;
        if (eng > 0.01 && m.x !== -9999) {
          const margin = cr + bulgeStrength + step;
          const c0 = Math.max(0, Math.floor((m.x - margin - padX) / step));
          const c1 = Math.min(cols - 1, Math.ceil((m.x + margin - padX) / step));
          const r0 = Math.max(0, Math.floor((m.y - margin - padY) / step));
          const r1 = Math.min(rows - 1, Math.ceil((m.y + margin - padY) / step));
          if (c1 >= c0 && r1 >= r0) {
            curBox = { c0, c1, r0, r1 };
          }
        }

        const dirty: GridBox | null =
          prevDirtyBox && curBox
            ? {
                c0: Math.min(prevDirtyBox.c0, curBox.c0),
                c1: Math.max(prevDirtyBox.c1, curBox.c1),
                r0: Math.min(prevDirtyBox.r0, curBox.r0),
                r1: Math.max(prevDirtyBox.r1, curBox.r1),
              }
            : curBox ?? prevDirtyBox;

        if (dirty) {
          const px0 = dirty.c0 === 0 ? 0 : Math.floor(padX + dirty.c0 * step);
          const py0 = dirty.r0 === 0 ? 0 : Math.floor(padY + dirty.r0 * step);
          const px1 = dirty.c1 === cols - 1 ? w : Math.ceil(padX + (dirty.c1 + 1) * step);
          const py1 = dirty.r1 === rows - 1 ? h : Math.ceil(padY + (dirty.r1 + 1) * step);

          ctx.clearRect(px0, py0, px1 - px0, py1 - py0);
          ctx.fillStyle = cachedGrad;
          ctx.beginPath();

          for (let r = dirty.r0; r <= dirty.r1; r++) {
            const rowOffset = r * cols;
            for (let c = dirty.c0; c <= dirty.c1; c++) {
              const d = dots[rowOffset + c];
              if (!d) continue;
              if (updateDot(d, m, eng, cr, crSq)) {
                hasMovement = true;
              }
              ctx.moveTo(d.sx + rad, d.sy);
              ctx.arc(d.sx, d.sy, rad, 0, TWO_PI);
            }
          }

          ctx.fill();
          prevDirtyBox = hasMovement || eng > 0 ? dirty : null;
        }
      } else {
        const len = dots.length;
        const t = frameCount * 0.02;
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = cachedGrad;
        ctx.beginPath();

        for (let i = 0; i < len; i++) {
          const d = dots[i];
          if (!d) continue;
          if (updateDot(d, m, eng, cr, crSq)) {
            hasMovement = true;
          }
          const drawY = d.sy + Math.sin(d.ax * 0.03 + t) * waveAmplitude;
          const drawX = d.sx + Math.cos(d.ay * 0.03 + t * 0.7) * waveAmplitude * 0.5;
          hasMovement = true;
          ctx.moveTo(drawX + rad, drawY);
          ctx.arc(drawX, drawY, rad, 0, TWO_PI);
        }

        ctx.fill();
      }

      if (!hasMovement && eng === 0 && glowOpacity.current === 0 && waveAmplitude === 0) {
        idleFramesRef.current++;
        if (idleFramesRef.current > 10) {
          rafRef.current = null;
          return;
        }
      } else {
        idleFramesRef.current = 0;
      }

      rafRef.current = requestAnimationFrame(renderFrame);
    }

    function startLoop() {
      if (!rafRef.current && isVisibleRef.current) {
        rafRef.current = requestAnimationFrame(renderFrame);
      }
    }

    function stopLoop() {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            isVisibleRef.current = true;
            idleFramesRef.current = 0;
            startLoop();
          } else {
            isVisibleRef.current = false;
            stopLoop();
          }
        });
      },
      { rootMargin: '0px' }
    );

    observer.observe(container);

    const resizeObserver = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(updateBounds, 100);
    });
    resizeObserver.observe(container);

    updateBounds();

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    return () => {
      observer.disconnect();
      resizeObserver.disconnect();
      stopLoop();
      window.clearTimeout(resizeTimer);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [
    dotRadius,
    dotSpacing,
    cursorRadius,
    cursorForce,
    bulgeOnly,
    bulgeStrength,
    glowRadius,
    waveAmplitude,
    gradientFrom,
    gradientTo,
  ]);

  return (
    <div ref={containerRef} className="dot-field-container" {...rest}>
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
        }}
      />
      <div
        ref={glowRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: `${glowRadius * 2}px`,
          height: `${glowRadius * 2}px`,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${glowColor} 0%, transparent 70%)`,
          opacity: 0,
          pointerEvents: 'none',
          willChange: 'transform, opacity',
        }}
      />
    </div>
  );
});

DotField.displayName = 'DotField';

export default DotField;
