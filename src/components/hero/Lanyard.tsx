import { useEffect, useId, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { portfolioData } from '../../portfolioData';

type LanyardProps = {
  person: typeof portfolioData.person;
  contact: typeof portfolioData.contact;
};

type Layout = {
  w: number;
  h: number;
  cardW: number;
  cardH: number;
  restY: number;
  lNat: number;
  anchorEndX: number;
  anchorEndY: number;
};

type SimState = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
  anchorX: number;
  anchorY: number;
  prevAnchorX: number;
  prevAnchorY: number;
  dropT: number;
  initialized: boolean;
};

type DragState = {
  pointerId: number;
  grabDX: number;
  grabDY: number;
  tx: number;
  ty: number;
  startClientX: number;
  startClientY: number;
  startTime: number;
  moved: boolean;
};

const GRAVITY = 2500;
const SPRING_K = 120;
const SPRING_C = 11;
const DROP_DURATION = 0.85;
const ANG_K = 52;
const ANG_C = 8.5;
const DRAG_K = 125;
const DRAG_C = 20;
const FIXED_STEP = 1 / 120;
const HOOK_GAP = 6;
const CARD_RATIO = 773 / 512;

export default function Lanyard({ person, contact }: LanyardProps) {
  const [flipped, setFlipped] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const hardwareRef = useRef<HTMLDivElement>(null);
  const strapShadowRef = useRef<SVGPathElement>(null);
  const strapPathRef = useRef<SVGPathElement>(null);
  const strapPrintPathRef = useRef<SVGPathElement>(null);
  const strapPrintId = useId();

  const layoutRef = useRef<Layout>({
    w: 600,
    h: 900,
    cardW: 260,
    cardH: 393,
    restY: 540,
    lNat: 300,
    anchorEndX: 300,
    anchorEndY: 0,
  });
  const simRef = useRef<SimState>({
    x: 300,
    y: -300,
    vx: 0,
    vy: 0,
    a: -0.12,
    va: 0,
    anchorX: 300,
    anchorY: -500,
    prevAnchorX: 300,
    prevAnchorY: -500,
    dropT: 0,
    initialized: false,
  });
  const dragRef = useRef<DragState | null>(null);
  const flipCountRef = useRef(0);

  useEffect(() => {
    const stage = stageRef.current;
    const cardEl = cardRef.current;
    const hardwareEl = hardwareRef.current;
    const strapEl = strapPathRef.current;
    const strapShadowEl = strapShadowRef.current;
    if (!stage || !cardEl || !hardwareEl || !strapEl || !strapShadowEl) return;

    const motionReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const measure = () => {
      const rect = stage.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w < 10 || h < 10) return;

      const prev = layoutRef.current;
      const isNarrow = w < 520;
      const cardW = isNarrow
        ? Math.round(Math.min(w * 0.72, 252))
        : Math.round(Math.min(w * 0.7, h * 0.38, 268));
      const cardH = cardW * CARD_RATIO;
      const cardTopOffset = Math.max(144, Math.min(158, h - cardH - 38));
      const restY = isNarrow ? cardTopOffset + cardH / 2 : h * 0.585;
      const anchorEndY = 0;
      const eqHookDist = restY - (cardH / 2 + HOOK_GAP) - anchorEndY;
      const lNat = eqHookDist - GRAVITY / SPRING_K;

      layoutRef.current = {
        w,
        h,
        cardW,
        cardH,
        restY,
        lNat,
        anchorEndX: w / 2,
        anchorEndY,
      };

      cardEl.style.width = `${cardW}px`;
      cardEl.style.height = `${cardH}px`;
      cardEl.style.setProperty('--card-w', `${cardW}px`);
      const strapWidth = Math.max(14, cardW * 0.112);
      strapEl.setAttribute('stroke-width', strapWidth.toFixed(2));
      strapShadowEl.setAttribute('stroke-width', (strapWidth + 2.5).toFixed(2));

      const sim = simRef.current;
      if (!sim.initialized) {
        sim.initialized = true;
        const startX = w / 2 - Math.min(34, w * 0.06);
        const startY = -(cardH + 170);
        sim.anchorX = startX;
        sim.anchorY = startY;
        sim.prevAnchorX = startX;
        sim.prevAnchorY = startY;
        if (motionReduced) {
          sim.x = w / 2;
          sim.y = restY;
          sim.anchorX = w / 2;
          sim.anchorY = anchorEndY;
          sim.prevAnchorX = w / 2;
          sim.prevAnchorY = anchorEndY;
          sim.dropT = DROP_DURATION;
          sim.a = 0;
        } else {
          sim.x = startX + 18;
          sim.y = startY + lNat + 58;
          sim.vx = 0;
          sim.vy = 650;
          sim.a = -0.14;
          sim.va = 0.3;
        }
      } else {
        const dy = layoutRef.current.restY - prev.restY;
        sim.x += layoutRef.current.anchorEndX - prev.anchorEndX;
        sim.y += dy * 0.5;
      }
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);

    let visible = true;
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 },
    );
    visibilityObserver.observe(stage);

    let raf = 0;
    let lastTime = performance.now();
    let accumulator = 0;

    const stepPhysics = (dt: number) => {
      const L = layoutRef.current;
      const S = simRef.current;
      const drag = dragRef.current;

      S.dropT = Math.min(DROP_DURATION, S.dropT + dt);
      const p = DROP_DURATION > 0 ? S.dropT / DROP_DURATION : 1;
      const ease = 1 - Math.pow(1 - p, 3);
      const startAnchorX = L.w / 2 - Math.min(34, L.w * 0.06);
      const startAnchorY = -(L.cardH + 170);

      S.anchorX = startAnchorX + (L.anchorEndX - startAnchorX) * ease;
      S.anchorY = startAnchorY + (L.anchorEndY - startAnchorY) * ease;
      const vAx = (S.anchorX - S.prevAnchorX) / dt;
      const vAy = (S.anchorY - S.prevAnchorY) / dt;
      S.prevAnchorX = S.anchorX;
      S.prevAnchorY = S.anchorY;

      const up = L.cardH / 2 + HOOK_GAP;
      const sinA = Math.sin(S.a);
      const cosA = Math.cos(S.a);
      const rx = up * sinA;
      const ry = -up * cosA;
      const hx = S.x + rx;
      const hy = S.y + ry;

      const dx = hx - S.anchorX;
      const dy = hy - S.anchorY;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / dist;
      const uy = dy / dist;

      const vHx = S.vx - S.va * ry;
      const vHy = S.vy + S.va * rx;
      const relU = (vHx - vAx) * ux + (vHy - vAy) * uy;
      const tension = Math.max(0, SPRING_K * (dist - L.lNat) + SPRING_C * relU);

      let ax = -tension * ux;
      let ay = GRAVITY - tension * uy;

      if (drag) {
        const minTx = -L.w * 0.12;
        const maxTx = L.w * 1.05;
        const minTy = L.cardH * 0.32;
        const maxTy = Math.max(minTy, L.h - L.cardH * 0.6);
        const tx = Math.min(maxTx, Math.max(minTx, drag.tx));
        const ty = Math.min(maxTy, Math.max(minTy, drag.ty));
        ax += (tx - S.x) * DRAG_K - S.vx * DRAG_C;
        ay += (ty - S.y) * DRAG_K - S.vy * DRAG_C;
      }

      const linDamp = Math.exp(-(drag ? 0.9 : 0.38) * dt);
      S.vx = (S.vx + ax * dt) * linDamp;
      S.vy = (S.vy + ay * dt) * linDamp;
      S.vx = Math.max(-4200, Math.min(4200, S.vx));
      S.vy = Math.max(-4200, Math.min(4200, S.vy));
      S.x += S.vx * dt;
      S.y += S.vy * dt;

      const strapAngle = Math.atan2(-(hx - S.anchorX), hy - S.anchorY);
      const targetAngle = drag
        ? strapAngle + Math.max(-0.28, Math.min(0.28, -S.vx * 0.00035))
        : strapAngle;
      let angleErr = targetAngle - S.a;
      angleErr = Math.atan2(Math.sin(angleErr), Math.cos(angleErr));
      const angAcc = angleErr * ANG_K - S.va * ANG_C;
      S.va = Math.max(-22, Math.min(22, S.va + angAcc * dt));
      S.a += S.va * dt;
    };

    const renderFrame = () => {
      const L = layoutRef.current;
      const S = simRef.current;
      const up = L.cardH / 2 + HOOK_GAP;
      const sinA = Math.sin(S.a);
      const cosA = Math.cos(S.a);
      const hx = S.x + up * sinA;
      const hy = S.y - up * cosA;

      cardEl.style.transform = `translate3d(${(S.x - L.cardW / 2).toFixed(2)}px, ${(
        S.y - L.cardH / 2
      ).toFixed(2)}px, 0) rotate(${S.a.toFixed(4)}rad)`;
      hardwareEl.style.transform = `translate3d(${hx.toFixed(2)}px, ${hy.toFixed(
        2,
      )}px, 0) rotate(${S.a.toFixed(4)}rad)`;

      const dx = hx - S.anchorX;
      const dy = hy - S.anchorY;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const slack = Math.max(0, L.lNat - dist);
      const mx = (S.anchorX + hx) / 2 - S.vx * 0.022;
      const my = (S.anchorY + hy) / 2 + slack * 0.45;
      const d = `M ${S.anchorX.toFixed(2)} ${S.anchorY.toFixed(2)} Q ${mx.toFixed(
        2,
      )} ${my.toFixed(2)} ${hx.toFixed(2)} ${hy.toFixed(2)}`;
      strapEl.setAttribute('d', d);
      strapShadowEl.setAttribute('d', d);

      const printInset = Math.min(42, L.cardW * 0.15);
      const ex = hx - (dx / dist) * printInset;
      const ey = hy - (dy / dist) * printInset;
      const pmx = (S.anchorX + ex) / 2 - S.vx * 0.022;
      const pmy = (S.anchorY + ey) / 2 + slack * 0.4;
      strapPrintPathRef.current?.setAttribute(
        'd',
        `M ${S.anchorX.toFixed(2)} ${S.anchorY.toFixed(2)} Q ${pmx.toFixed(2)} ${pmy.toFixed(
          2,
        )} ${ex.toFixed(2)} ${ey.toFixed(2)}`,
      );
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const frameDt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      if (!visible || document.hidden || !simRef.current.initialized) return;

      accumulator = Math.min(accumulator + frameDt, FIXED_STEP * 10);
      while (accumulator >= FIXED_STEP) {
        stepPhysics(FIXED_STEP);
        accumulator -= FIXED_STEP;
      }
      renderFrame();
    };

    renderFrame();
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      visibilityObserver.disconnect();
    };
  }, []);

  const triggerFlip = () => {
    flipCountRef.current += 1;
    const direction = flipCountRef.current % 2 === 1 ? 1 : -1;
    setFlipped((value) => !value);
    simRef.current.va += direction * 1.35;
    simRef.current.vy -= 40;
  };

  const getStagePoint = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    return { x: clientX - (rect?.left ?? 0), y: clientY - (rect?.top ?? 0) };
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    event.preventDefault();
    const point = getStagePoint(event.clientX, event.clientY);
    const sim = simRef.current;
    dragRef.current = {
      pointerId: event.pointerId,
      grabDX: sim.x - point.x,
      grabDY: sim.y - point.y,
      tx: sim.x,
      ty: sim.y,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startTime: performance.now(),
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    stageRef.current?.classList.add('is-dragging-card');
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const point = getStagePoint(event.clientX, event.clientY);
    drag.tx = point.x + drag.grabDX;
    drag.ty = point.y + drag.grabDY;
    if (
      Math.hypot(
        event.clientX - drag.startClientX,
        event.clientY - drag.startClientY,
      ) > 7
    ) {
      drag.moved = true;
    }
  };

  const endPointer = (event: ReactPointerEvent<HTMLDivElement>, isCancel: boolean) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(drag.pointerId)) {
      event.currentTarget.releasePointerCapture(drag.pointerId);
    }
    dragRef.current = null;
    stageRef.current?.classList.remove('is-dragging-card');
    if (!isCancel && !drag.moved && performance.now() - drag.startTime < 450) {
      triggerFlip();
    }
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      triggerFlip();
    }
  };

  const githubHandle = contact.github.replace(/^https?:\/\/(www\.)?github\.com\//, '');
  const linkedinHandle = contact.linkedin
    .replace(/^https?:\/\/(www\.)?linkedin\.com\/in\//, '')
    .replace(/^https?:\/\/(www\.)?linkedin\.com\//, '')
    .replace(/\/$/, '');

  return (
    <div className="hero-lanyard-column">
      <div
        ref={stageRef}
        className="hero-lanyard-stage"
        aria-label={`Interactive ID card for ${person.name}. Drag to pull, click to flip.`}
      >
        <svg className="lanyard-svg" aria-hidden="true">
          <defs>
            <path id={strapPrintId} ref={strapPrintPathRef} d="" fill="none" />
          </defs>
          <path
            ref={strapShadowRef}
            className="lanyard-strap-shadow"
            d=""
            fill="none"
            stroke="#08090b"
            strokeLinecap="round"
          />
          <path
            ref={strapPathRef}
            className="lanyard-strap-line"
            d=""
            fill="none"
            stroke="#1c1e23"
            strokeLinecap="round"
          />
          <text className="lanyard-strap-text">
            <textPath href={`#${strapPrintId}`} startOffset="12">
              {'DHRUV MEHTA  ✦  '.repeat(18)}
            </textPath>
          </text>
        </svg>

        <div ref={hardwareRef} className="lanyard-hardware" aria-hidden="true">
          <span className="lanyard-hook-ring" />
          <span className="lanyard-clamp-block" />
        </div>

        <div
          ref={cardRef}
          className="id-card-positioner"
          role="button"
          tabIndex={0}
          aria-pressed={flipped}
          aria-label={
            flipped
              ? `${person.name} ID card back. Click to show front.`
              : `${person.name} ID card front. Drag to pull, click to flip for contact details.`
          }
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(event) => endPointer(event, false)}
          onPointerCancel={(event) => endPointer(event, true)}
          onKeyDown={handleKeyDown}
        >
          <div className={`id-card-flip${flipped ? ' is-flipped' : ''}`}>
            <div className="id-card-face id-card-front">
              <span className="id-card-slot" aria-hidden="true" />
              <div className="id-card-top">
                <span className="id-card-brand">{person.firstName}</span>
              </div>
              <div className="id-card-portrait-glow" aria-hidden="true" />
              <img
                className="id-card-cutout"
                src="/avatar-cutout.webp"
                alt={person.name}
                draggable={false}
                loading="eager"
                decoding="async"
              />
              <div className="id-card-front-scrim" />
              <div className="id-card-front-info">
                <p className="id-card-name">{person.name}</p>
                <p className="id-card-role">Backend Architect</p>
              </div>
            </div>

            <div className="id-card-face id-card-back">
              <span className="id-card-slot" aria-hidden="true" />
              <div className="id-card-back-body">
                <div>
                  <h2 className="id-card-greeting">
                    Hi, I&apos;m
                    <br />
                    {person.firstName}.
                  </h2>
                  <p className="id-card-tagline">Backend &amp; AI systems</p>
                </div>
                <dl className="id-card-rows">
                  <div className="id-card-row">
                    <dt>Say hey</dt>
                    <dd className="id-card-value-email">{contact.email}</dd>
                  </div>
                  <div className="id-card-row">
                    <dt>GitHub</dt>
                    <dd>{githubHandle}</dd>
                  </div>
                  <div className="id-card-row">
                    <dt>LinkedIn</dt>
                    <dd>{linkedinHandle}</dd>
                  </div>
                  <div className="id-card-row">
                    <dt>Based</dt>
                    <dd>Delhi NCR</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <p className="lanyard-caption">drag to pull · click to flip</p>
      </div>
    </div>
  );
}
