import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

type RopeNode = {
  x: number;
  y: number;
  oldX: number;
  oldY: number;
  prevX: number;
  prevY: number;
  pinned?: boolean;
};

type Point2D = {
  x: number;
  y: number;
};

type DragTarget =
  | { kind: 'card'; dxLocal: number; dyLocal: number }
  | { kind: 'rope'; index: number };

type PointerDrag = {
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  lastMoveAt: number;
  startedAt: number;
  maxDistance: number;
  target: DragTarget;
  captureElement: HTMLElement;
};

type Simulation = {
  cardOnly: boolean;
  rope: RopeNode[];
  interpRope: Point2D[];
  samples: Point2D[];
  upper: Point2D[];
  lower: Point2D[];
  theta: number;
  prevTheta: number;
  omega: number;
  claspVx: number;
  mobileOffsetX: number;
  mobileOffsetY: number;
  mobileTiltX: number;
  mobileTiltY: number;
  anchorX: number;
  anchorY: number;
  restLength: number;
  hookOffset: number;
  slotY: number;
  cardWidth: number;
  cardHeight: number;
  width: number;
  worldHeight: number;
  scale: number;
  dirtyMinX: number;
  dirtyMaxX: number;
  dirtyMaxY: number;
  idleFrames: number;
};

type LanyardRefs = {
  heroRef: RefObject<HTMLElement | null>;
};

const ROPE_NODE_COUNT = 7;
const ROPE_SEGMENT_COUNT = ROPE_NODE_COUNT - 1;
const ROPE_REST_LENGTH = 22.5;
const CARD_WIDTH = 288;
const CARD_HEIGHT = 404;
const SLOT_Y = 17;
const HOOK_OFFSET = 18;
const SUBDIVISIONS = 6;
const SAMPLE_COUNT = ROPE_SEGMENT_COUNT * SUBDIVISIONS + 1;

const FIXED_STEP = 1 / 120;
const MAX_STEPS_PER_FRAME = 8;
const GRAVITY = 1750;
const ROPE_DAMPING = Math.exp(-5.5 * FIXED_STEP);
const CARD_ANGULAR_DAMPING = Math.exp(-4.8 * FIXED_STEP);
const SOLVER_ITERATIONS = 12;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function makeNode(x: number, y: number, pinned = false): RopeNode {
  return { x, y, oldX: x, oldY: y, prevX: x, prevY: y, pinned };
}

function catmullRom(a: number, b: number, c: number, d: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * b +
      (-a + c) * t +
      (2 * a - 5 * b + 4 * c - d) * t2 +
      (-a + 3 * b - 3 * c + d) * t3)
  );
}

function getCardPlacement(
  claspX: number,
  claspY: number,
  theta: number,
  sim: Simulation,
): { pivotX: number; pivotY: number; topLeftX: number; topLeftY: number } {
  const sin = Math.sin(theta);
  const cos = Math.cos(theta);
  // Card hangs downward along (-sin, cos) in CSS clockwise rotation coordinates
  const pivotX = claspX - sin * sim.hookOffset;
  const pivotY = claspY + cos * sim.hookOffset;
  const halfW = sim.cardWidth * 0.5;
  const topLeftX = pivotX - halfW * cos + sim.slotY * sin;
  const topLeftY = pivotY - halfW * sin - sim.slotY * cos;
  return { pivotX, pivotY, topLeftX, topLeftY };
}

function drawPlainStrap(ctx: CanvasRenderingContext2D, sim: Simulation): void {
  const { interpRope, samples, upper, lower, scale } = sim;
  let writeIdx = 0;

  for (let seg = 0; seg < interpRope.length - 1; seg += 1) {
    const p0 = interpRope[Math.max(0, seg - 1)];
    const p1 = interpRope[seg];
    const p2 = interpRope[seg + 1];
    const p3 = interpRope[Math.min(interpRope.length - 1, seg + 2)];

    for (let step = 0; step < SUBDIVISIONS; step += 1) {
      const t = step / SUBDIVISIONS;
      samples[writeIdx].x = catmullRom(p0.x, p1.x, p2.x, p3.x, t);
      samples[writeIdx].y = catmullRom(p0.y, p1.y, p2.y, p3.y, t);
      writeIdx += 1;
    }
  }
  const last = interpRope[interpRope.length - 1];
  samples[writeIdx].x = last.x;
  samples[writeIdx].y = last.y;

  const halfWidth = 12.5 * scale;
  const count = samples.length;

  for (let i = 0; i < count; i += 1) {
    const prev = samples[Math.max(0, i - 1)];
    const next = samples[Math.min(count - 1, i + 1)];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const tLen = Math.max(0.0001, Math.hypot(tx, ty));
    const nx = -ty / tLen;
    const ny = tx / tLen;

    upper[i].x = samples[i].x + nx * halfWidth;
    upper[i].y = samples[i].y + ny * halfWidth;
    lower[i].x = samples[i].x - nx * halfWidth;
    lower[i].y = samples[i].y - ny * halfWidth;
  }

  // Single continuous plain dark fabric ribbon polygon
  ctx.beginPath();
  ctx.moveTo(upper[0].x, upper[0].y);
  for (let i = 1; i < count; i += 1) {
    ctx.lineTo(upper[i].x, upper[i].y);
  }
  for (let i = count - 1; i >= 0; i -= 1) {
    ctx.lineTo(lower[i].x, lower[i].y);
  }
  ctx.closePath();

  const clasp = interpRope[interpRope.length - 1];
  const strapGrad = ctx.createLinearGradient(
    clasp.x - halfWidth,
    0,
    clasp.x + halfWidth,
    0,
  );
  strapGrad.addColorStop(0, '#101114');
  strapGrad.addColorStop(0.5, '#202226');
  strapGrad.addColorStop(1, '#101114');
  ctx.fillStyle = strapGrad;
  ctx.fill();

  // Subtle woven edge trim along left and right borders
  ctx.beginPath();
  ctx.moveTo(upper[0].x, upper[0].y);
  for (let i = 1; i < count; i += 1) {
    ctx.lineTo(upper[i].x, upper[i].y);
  }
  ctx.moveTo(lower[0].x, lower[0].y);
  for (let i = 1; i < count; i += 1) {
    ctx.lineTo(lower[i].x, lower[i].y);
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = Math.max(0.5, 0.8 * scale);
  ctx.stroke();
}

function drawClasp(
  ctx: CanvasRenderingContext2D,
  sim: Simulation,
  theta: number,
): void {
  const { interpRope, scale } = sim;
  const clasp = interpRope[interpRope.length - 1];
  const prev = interpRope[interpRope.length - 2];
  const ropeAngle = Math.atan2(clasp.y - prev.y, clasp.x - prev.x) - Math.PI / 2;
  const claspAngle = ropeAngle * 0.4 + theta * 0.6;

  ctx.save();
  ctx.translate(clasp.x, clasp.y);
  ctx.rotate(claspAngle);

  // Silver hook dipping cleanly into the card's recessed slot
  ctx.beginPath();
  ctx.roundRect(-3.8 * scale, 4 * scale, 7.6 * scale, 16 * scale, 3.8 * scale);
  ctx.fillStyle = '#aeb3ba';
  ctx.fill();
  ctx.strokeStyle = 'rgba(20, 22, 26, 0.75)';
  ctx.lineWidth = 0.9 * scale;
  ctx.stroke();

  // Brushed silver rectangular clamp gripping the strap end
  const clampGrad = ctx.createLinearGradient(-13.5 * scale, 0, 13.5 * scale, 0);
  clampGrad.addColorStop(0, '#6c7178');
  clampGrad.addColorStop(0.35, '#e2e5e9');
  clampGrad.addColorStop(0.65, '#cfd3d8');
  clampGrad.addColorStop(1, '#686d74');

  ctx.fillStyle = clampGrad;
  ctx.beginPath();
  ctx.roundRect(-13.5 * scale, -8 * scale, 27 * scale, 14.5 * scale, 3.5 * scale);
  ctx.fill();
  ctx.strokeStyle = 'rgba(24, 26, 30, 0.8)';
  ctx.lineWidth = 0.9 * scale;
  ctx.stroke();

  // Subtle center rivet
  ctx.beginPath();
  ctx.arc(0, -0.5 * scale, 2 * scale, 0, Math.PI * 2);
  ctx.fillStyle = '#474b52';
  ctx.fill();

  ctx.restore();
}

export default function useLanyardPhysics({ heroRef }: LanyardRefs) {
  const columnRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const flippedRef = useRef(false);
  const dragRef = useRef<PointerDrag | null>(null);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    const hero = heroRef.current;
    const column = columnRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const cardElement = cardRef.current;
    const tiltElement = tiltRef.current;
    const glareElement = glareRef.current;
    if (!column || !stage || !canvas || !cardElement) return;
    const eventRoot = hero ?? column;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to create the lanyard canvas context.');

    let visible = true;
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;
    let frameId = 0;
    let lastTimestamp = 0;
    let accumulator = 0;
    let pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    let simulation: Simulation | null = null;
    let stageWidth = 0;
    let stageHeight = 0;

    const wakeLoop = () => {
      if (simulation) simulation.idleFrames = 0;
      if (visible && !reducedMotion && simulation && frameId === 0) {
        lastTimestamp = 0;
        frameId = requestAnimationFrame(runFrame);
      }
    };

    const flipCard = () => {
      flippedRef.current = !flippedRef.current;
      setFlipped(flippedRef.current);
      if (simulation && !reducedMotion) {
        if (simulation.cardOnly) {
          simulation.mobileTiltY += flippedRef.current ? 8 : -8;
        } else {
          simulation.omega += flippedRef.current ? 0.35 : -0.35;
        }
      }
      wakeLoop();
    };

    const updateCardDOM = (sim: Simulation, theta: number) => {
      if (sim.cardOnly) {
        const baseLeft = sim.width * 0.5 - sim.cardWidth * 0.5;
        const baseTop = 8;
        const tx = baseLeft + sim.mobileOffsetX;
        const ty = baseTop + sim.mobileOffsetY;
        const rot = clamp(sim.mobileOffsetX * 0.0014, -0.1, 0.1);

        cardElement.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotate(${rot.toFixed(4)}rad)`;

        if (tiltElement) {
          tiltElement.style.transform = `rotateY(${sim.mobileTiltY.toFixed(2)}deg) rotateX(${sim.mobileTiltX.toFixed(2)}deg)`;
        }

        if (glareElement) {
          const glareShiftX = clamp(sim.mobileTiltY * 4, -60, 60);
          glareElement.style.transform = `translate3d(${glareShiftX.toFixed(1)}px, 0, 0)`;
        }
        return;
      }

      const clasp = sim.interpRope[sim.interpRope.length - 1];
      const { topLeftX, topLeftY } = getCardPlacement(clasp.x, clasp.y, theta, sim);

      cardElement.style.transform = `translate3d(${topLeftX.toFixed(2)}px, ${topLeftY.toFixed(2)}px, 0) rotate(${theta.toFixed(4)}rad)`;

      if (tiltElement) {
        const yawDeg = clamp(-sim.omega * 3.2, -12, 12);
        const pitchDeg = clamp(Math.abs(theta) * 4, 0, 5);
        tiltElement.style.transform = `rotateY(${yawDeg.toFixed(2)}deg) rotateX(${pitchDeg.toFixed(2)}deg)`;
      }

      if (glareElement) {
        const glareShiftX = clamp(Math.sin(theta) * 48 - sim.omega * 8, -60, 60);
        glareElement.style.transform = `translate3d(${glareShiftX.toFixed(1)}px, 0, 0)`;
      }
    };

    const render = (alpha = 1) => {
      if (!simulation) return;
      const sim = simulation;

      if (sim.cardOnly) {
        updateCardDOM(sim, 0);
        return;
      }

      for (let i = 0; i < sim.rope.length; i += 1) {
        const node = sim.rope[i];
        sim.interpRope[i].x = node.prevX + (node.x - node.prevX) * alpha;
        sim.interpRope[i].y = node.prevY + (node.y - node.prevY) * alpha;
      }
      const theta = sim.prevTheta + (sim.theta - sim.prevTheta) * alpha;

      // Clear only the dirty band covering the strap + clasp
      let minX = sim.width;
      let maxX = 0;
      let maxY = 0;
      for (let i = 0; i < sim.interpRope.length; i += 1) {
        const p = sim.interpRope[i];
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }

      const padX = 34 * sim.scale;
      const padY = 36 * sim.scale;
      const curMinX = Math.max(0, Math.floor(minX - padX));
      const curMaxX = Math.min(sim.width, Math.ceil(maxX + padX));
      const curMaxY = Math.min(sim.worldHeight, Math.ceil(maxY + padY));

      const clearMinX = Math.min(sim.dirtyMinX, curMinX);
      const clearMaxX = Math.max(sim.dirtyMaxX, curMaxX);
      const clearMaxY = Math.max(sim.dirtyMaxY, curMaxY);

      if (clearMaxX > clearMinX && clearMaxY > 0) {
        ctx.clearRect(clearMinX, 0, clearMaxX - clearMinX, clearMaxY);
      }

      sim.dirtyMinX = curMinX;
      sim.dirtyMaxX = curMaxX;
      sim.dirtyMaxY = curMaxY;

      drawPlainStrap(ctx, sim);
      drawClasp(ctx, sim, theta);
      updateCardDOM(sim, theta);
    };

    const createSimulation = (width: number, height: number): void => {
      if (width <= 0 || height <= 0) return;

      stageWidth = width;
      stageHeight = height;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

      const viewportWidth = window.innerWidth || width;
      const viewportHeight = window.innerHeight || height;
      const isDesktop = viewportWidth >= 1024;
      const isMobile = viewportWidth < 768;

      let scale = 1;
      if (isMobile) {
        scale = clamp((width - 28) / CARD_WIDTH, 0.78, 1);
      } else if (isDesktop) {
        const widthScale = clamp((width * 0.42) / CARD_WIDTH, 0.78, 1.08);
        const heightScale = clamp((viewportHeight - 185) / CARD_HEIGHT, 0.78, 1.08);
        scale = Math.min(widthScale, heightScale);
      } else {
        scale = clamp((width - 48) / CARD_WIDTH, 0.84, 1);
      }

      const cardWidth = CARD_WIDTH * scale;
      const cardHeight = CARD_HEIGHT * scale;
      const restLength = ROPE_REST_LENGTH * scale;
      const hookOffset = HOOK_OFFSET * scale;
      const slotY = SLOT_Y * scale;
      const anchorY = -4;
      const ropeSpan = ROPE_SEGMENT_COUNT * restLength;
      const restingClaspY = anchorY + ropeSpan;
      const restingCardTopY = restingClaspY + hookOffset - slotY;

      const worldHeight = isMobile
        ? Math.ceil(8 + cardHeight + 48 * scale)
        : isDesktop
          ? Math.max(height, Math.ceil(restingCardTopY + cardHeight + 56))
          : Math.ceil(restingCardTopY + cardHeight + 50 * scale);

      if (isMobile) {
        canvas.style.display = 'none';
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      } else {
        canvas.style.display = 'block';
        const backingWidth = Math.round(width * pixelRatio);
        const backingHeight = Math.round(worldHeight * pixelRatio);
        canvas.width = backingWidth;
        canvas.height = backingHeight;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${worldHeight}px`;
        ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      }

      column.style.setProperty('--lanyard-world-height', `${worldHeight}px`);

      const anchorX = isDesktop
        ? Math.min(width * 0.78, width - cardWidth * 0.5 - 20)
        : width * 0.5;
      column.style.setProperty('--lanyard-anchor-x', `${anchorX}px`);

      const captionY = isMobile
        ? Math.round(8 + cardHeight + 18 * scale)
        : Math.round(restingCardTopY + cardHeight + 20 * scale);
      column.style.setProperty('--lanyard-caption-y', `${captionY}px`);

      cardElement.style.setProperty('--lanyard-scale', String(scale));
      cardElement.style.width = `${cardWidth}px`;
      cardElement.style.height = `${cardHeight}px`;

      const rope = Array.from({ length: ROPE_NODE_COUNT }, (_, index) =>
        makeNode(anchorX, anchorY + index * restLength, index === 0),
      );

      const initialTheta = reducedMotion || isMobile ? 0 : -0.045;

      simulation = {
        cardOnly: isMobile,
        rope,
        interpRope: rope.map((p) => ({ x: p.x, y: p.y })),
        samples: Array.from({ length: SAMPLE_COUNT }, () => ({ x: anchorX, y: anchorY })),
        upper: Array.from({ length: SAMPLE_COUNT }, () => ({ x: anchorX, y: anchorY })),
        lower: Array.from({ length: SAMPLE_COUNT }, () => ({ x: anchorX, y: anchorY })),
        theta: initialTheta,
        prevTheta: initialTheta,
        omega: 0,
        claspVx: 0,
        mobileOffsetX: 0,
        mobileOffsetY: 0,
        mobileTiltX: 0,
        mobileTiltY: 0,
        anchorX,
        anchorY,
        restLength,
        hookOffset,
        slotY,
        cardWidth,
        cardHeight,
        width,
        worldHeight,
        scale,
        dirtyMinX: 0,
        dirtyMaxX: width,
        dirtyMaxY: worldHeight,
        idleFrames: 0,
      };

      render(1);
    };

    const step = (sim: Simulation): void => {
      const drag = dragRef.current;

      if (sim.cardOnly) {
        if (drag && drag.target.kind === 'card') {
          const dx = clamp(drag.x - drag.startX, -42, 42);
          const dy = clamp(drag.y - drag.startY, -24, 24);
          sim.mobileOffsetX += (dx * 0.45 - sim.mobileOffsetX) * 0.25;
          sim.mobileOffsetY += (dy * 0.25 - sim.mobileOffsetY) * 0.25;
          sim.mobileTiltY += (clamp(dx * 0.35, -14, 14) - sim.mobileTiltY) * 0.25;
          sim.mobileTiltX += (clamp(-dy * 0.25, -10, 10) - sim.mobileTiltX) * 0.25;
        } else {
          const spring = 0.14;
          sim.mobileOffsetX += -sim.mobileOffsetX * spring;
          sim.mobileOffsetY += -sim.mobileOffsetY * spring;
          sim.mobileTiltY += -sim.mobileTiltY * spring;
          sim.mobileTiltX += -sim.mobileTiltX * spring;
        }
        return;
      }

      const gravityDelta = GRAVITY * FIXED_STEP * FIXED_STEP;

      // 1. Integrate rope nodes with clean exponential damping
      for (let i = 1; i < sim.rope.length; i += 1) {
        const node = sim.rope[i];
        node.prevX = node.x;
        node.prevY = node.y;
        const vx = (node.x - node.oldX) * ROPE_DAMPING;
        const vy = (node.y - node.oldY) * ROPE_DAMPING;
        node.oldX = node.x;
        node.oldY = node.y;
        node.x += vx;
        node.y += vy + gravityDelta;
      }

      // Card weight hanging on the clasp pulls the strap taut cleanly
      const clasp = sim.rope[sim.rope.length - 1];
      clasp.y += gravityDelta * 1.6;

      // 2. Apply direct, jitter-free pointer drag
      sim.prevTheta = sim.theta;
      let dragTorque = 0;

      if (drag) {
        if (drag.target.kind === 'rope') {
          const node = sim.rope[drag.target.index];
          const dx = (drag.x - node.x) * 0.48;
          const dy = (drag.y - node.y) * 0.48;
          node.x += dx;
          node.y += dy;
          node.oldX += dx * 0.85;
          node.oldY += dy * 0.85;
        } else {
          const cos = Math.cos(sim.theta);
          const sin = Math.sin(sim.theta);
          const pivotX = clasp.x - sin * sim.hookOffset;
          const pivotY = clasp.y + cos * sim.hookOffset;
          const rx = drag.target.dxLocal * cos - drag.target.dyLocal * sin;
          const ry = drag.target.dxLocal * sin + drag.target.dyLocal * cos;

          const errX = drag.x - (pivotX + rx);
          const errY = drag.y - (pivotY + ry);

          const pullX = errX * 0.42;
          const pullY = errY * 0.42;
          clasp.x += pullX;
          clasp.y += pullY;
          clasp.oldX += pullX * 0.86;
          clasp.oldY += pullY * 0.86;

          const leverSq = Math.max(2500, rx * rx + ry * ry);
          dragTorque = clamp(((rx * errY - ry * errX) / leverSq) * 28, -14, 14);
          sim.omega *= 0.9;
        }
      }

      // 3. Solve inextensible strap distance constraints
      for (let iter = 0; iter < SOLVER_ITERATIONS; iter += 1) {
        for (let i = 0; i < sim.rope.length - 1; i += 1) {
          const a = sim.rope[i];
          const b = sim.rope[i + 1];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 0.0001) continue;

          const diff = (dist - sim.restLength) / dist;
          const corrX = dx * diff;
          const corrY = dy * diff;

          if (a.pinned) {
            b.x -= corrX;
            b.y -= corrY;
          } else {
            a.x += corrX * 0.5;
            a.y += corrY * 0.5;
            b.x -= corrX * 0.5;
            b.y -= corrY * 0.5;
          }
        }
      }

      // Keep strap nodes within horizontal bounds
      for (let i = 1; i < sim.rope.length; i += 1) {
        const node = sim.rope[i];
        const margin = sim.cardWidth * 0.45;
        if (node.x < margin) {
          node.x = margin;
          node.oldX = margin;
        } else if (node.x > sim.width - margin) {
          node.x = sim.width - margin;
          node.oldX = sim.width - margin;
        }
      }

      // 4. Analytical rigid-body pendulum for the card angle
      const nextClaspVx = (clasp.x - clasp.oldX) / FIXED_STEP;
      const claspAx = clamp((nextClaspVx - sim.claspVx) / FIXED_STEP, -3500, 3500);
      sim.claspVx = nextClaspVx;

      const effectiveLength = sim.cardHeight * 0.52;
      const gravityAlpha = -(GRAVITY * 1.15 / effectiveLength) * Math.sin(sim.theta);
      const pivotAlpha = (claspAx / effectiveLength) * Math.cos(sim.theta) * 0.28;

      sim.omega = (sim.omega + (gravityAlpha + pivotAlpha + dragTorque) * FIXED_STEP) * CARD_ANGULAR_DAMPING;
      sim.theta += sim.omega * FIXED_STEP;

      const maxAngle = 0.78;
      if (sim.theta > maxAngle) {
        sim.theta = maxAngle;
        sim.omega *= -0.25;
      } else if (sim.theta < -maxAngle) {
        sim.theta = -maxAngle;
        sim.omega *= -0.25;
      }
    };

    const isSettled = (sim: Simulation): boolean => {
      if (dragRef.current) return false;

      if (sim.cardOnly) {
        return (
          Math.abs(sim.mobileOffsetX) < 0.05 &&
          Math.abs(sim.mobileOffsetY) < 0.05 &&
          Math.abs(sim.mobileTiltX) < 0.05 &&
          Math.abs(sim.mobileTiltY) < 0.05
        );
      }

      if (Math.abs(sim.theta) > 0.0008 || Math.abs(sim.omega) > 0.002) return false;

      let ropeMotion = 0;
      for (let i = 1; i < sim.rope.length; i += 1) {
        const n = sim.rope[i];
        const dx = n.x - n.oldX;
        const dy = n.y - n.oldY;
        ropeMotion += dx * dx + dy * dy;
      }
      return ropeMotion < 0.0015;
    };

    const stopLoop = (): void => {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      lastTimestamp = 0;
      accumulator = 0;
    };

    function runFrame(timestamp: number): void {
      frameId = 0;
      if (!visible || reducedMotion || !simulation) return;

      if (lastTimestamp === 0) lastTimestamp = timestamp;
      const elapsed = Math.min((timestamp - lastTimestamp) / 1000, FIXED_STEP * MAX_STEPS_PER_FRAME);
      lastTimestamp = timestamp;
      accumulator += elapsed;

      let steps = 0;
      while (accumulator >= FIXED_STEP && steps < MAX_STEPS_PER_FRAME) {
        step(simulation);
        accumulator -= FIXED_STEP;
        steps += 1;
      }

      const alpha = accumulator / FIXED_STEP;
      render(alpha);

      if (isSettled(simulation)) {
        simulation.idleFrames += 1;
        if (simulation.idleFrames > 24) {
          simulation.theta = 0;
          simulation.prevTheta = 0;
          simulation.omega = 0;
          simulation.mobileOffsetX = 0;
          simulation.mobileOffsetY = 0;
          simulation.mobileTiltX = 0;
          simulation.mobileTiltY = 0;
          render(1);
          return;
        }
      } else {
        simulation.idleFrames = 0;
      }

      frameId = requestAnimationFrame(runFrame);
    }

    const startLoop = (): void => {
      if (visible && !reducedMotion && simulation && frameId === 0) {
        frameId = requestAnimationFrame(runFrame);
      }
    };

    const cachedStageOffset = { docLeft: 0, docTop: 0 };

    const updateStageOffset = () => {
      const rect = stage.getBoundingClientRect();
      cachedStageOffset.docLeft = rect.left + window.scrollX;
      cachedStageOffset.docTop = rect.top + window.scrollY;
    };

    const getLocalPointer = (event: PointerEvent): Point2D => ({
      x: event.pageX - cachedStageOffset.docLeft,
      y: event.pageY - cachedStageOffset.docTop,
    });

    const onPointerDown = (event: PointerEvent): void => {
      if (!simulation || dragRef.current || event.button !== 0) return;
      updateStageOffset();
      const pointer = getLocalPointer(event);
      const target = event.target;
      const isCard = target instanceof Node && cardElement.contains(target);
      let dragTarget: DragTarget | null = null;
      let captureElement: HTMLElement = eventRoot;

      if (isCard) {
        if (target instanceof Element && target.closest('a, button')) return;
        const clasp = simulation.rope[simulation.rope.length - 1];
        const { pivotX, pivotY } = getCardPlacement(clasp.x, clasp.y, simulation.theta, simulation);
        const dx = pointer.x - pivotX;
        const dy = pointer.y - pivotY;
        const cos = Math.cos(simulation.theta);
        const sin = Math.sin(simulation.theta);
        dragTarget = {
          kind: 'card',
          dxLocal: clamp(dx * cos + dy * sin, -simulation.cardWidth * 0.5, simulation.cardWidth * 0.5),
          dyLocal: clamp(-dx * sin + dy * cos, -simulation.slotY, simulation.cardHeight - simulation.slotY),
        };
        captureElement = cardElement;
      } else if (!simulation.cardOnly) {
        let closestIndex = -1;
        let closestDistance = 24;
        for (let i = 1; i < simulation.rope.length; i += 1) {
          const p = simulation.rope[i];
          const d = Math.hypot(pointer.x - p.x, pointer.y - p.y);
          if (d <= closestDistance) {
            closestIndex = i;
            closestDistance = d;
          }
        }
        if (closestIndex >= 0) dragTarget = { kind: 'rope', index: closestIndex };
      }

      if (!dragTarget) return;
      if (!simulation.cardOnly) {
        event.preventDefault();
      }
      captureElement.setPointerCapture(event.pointerId);
      const now = performance.now();
      dragRef.current = {
        pointerId: event.pointerId,
        startX: pointer.x,
        startY: pointer.y,
        x: pointer.x,
        y: pointer.y,
        vx: 0,
        vy: 0,
        lastMoveAt: now,
        startedAt: now,
        maxDistance: 0,
        target: dragTarget,
        captureElement,
      };
      wakeLoop();
    };

    const onPointerMove = (event: PointerEvent): void => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      const pointer = getLocalPointer(event);
      const now = performance.now();
      const dt = Math.max(0.004, (now - drag.lastMoveAt) / 1000);
      const instVx = (pointer.x - drag.x) / dt;
      const instVy = (pointer.y - drag.y) / dt;

      drag.vx = drag.vx * 0.6 + instVx * 0.4;
      drag.vy = drag.vy * 0.6 + instVy * 0.4;
      drag.lastMoveAt = now;
      drag.x = pointer.x;
      drag.y = pointer.y;
      drag.maxDistance = Math.max(
        drag.maxDistance,
        Math.hypot(pointer.x - drag.startX, pointer.y - drag.startY),
      );
      wakeLoop();
    };

    const finishPointer = (event: PointerEvent, allowFlip: boolean): void => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      const pointer = getLocalPointer(event);
      drag.maxDistance = Math.max(
        drag.maxDistance,
        Math.hypot(pointer.x - drag.startX, pointer.y - drag.startY),
      );

      if (drag.captureElement.hasPointerCapture(event.pointerId)) {
        drag.captureElement.releasePointerCapture(event.pointerId);
      }

      const sim = simulation;
      const isClick =
        allowFlip &&
        drag.target.kind === 'card' &&
        drag.maxDistance < 8 &&
        performance.now() - drag.startedAt < 280;

      if (isClick) {
        dragRef.current = null;
        flipCard();
        return;
      }

      // Smooth controlled throw momentum on release (desktop/tablet lanyard mode)
      if (sim && !sim.cardOnly && performance.now() - drag.lastMoveAt < 70) {
        const clasp = sim.rope[sim.rope.length - 1];
        const throwVx = clamp(drag.vx * 0.25, -750, 750) * FIXED_STEP;
        const throwVy = clamp(drag.vy * 0.2, -550, 550) * FIXED_STEP;
        clasp.oldX = clasp.x - throwVx;
        clasp.oldY = clasp.y - throwVy;

        if (drag.target.kind === 'card') {
          sim.omega = clamp(sim.omega - drag.vx * 0.0014, -3.5, 3.5);
        }
      }

      dragRef.current = null;
      wakeLoop();
    };

    const onPointerUp = (event: PointerEvent): void => finishPointer(event, true);
    const onPointerCancel = (event: PointerEvent): void => finishPointer(event, false);

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        flipCard();
      }
    };

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      createSimulation(entry.contentRect.width, entry.contentRect.height);
      startLoop();
    });
    resizeObserver.observe(stage);

    const onMotionChange = (event: MediaQueryListEvent): void => {
      reducedMotion = event.matches;
      stopLoop();
      if (stageWidth && stageHeight) createSimulation(stageWidth, stageHeight);
      startLoop();
    };
    motionQuery.addEventListener('change', onMotionChange);

    let intersectionObserver: IntersectionObserver | null = null;
    if (hero && 'IntersectionObserver' in window) {
      intersectionObserver = new IntersectionObserver(([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (visible) wakeLoop();
        else stopLoop();
      });
      intersectionObserver.observe(hero);
    }

    eventRoot.addEventListener('pointerdown', onPointerDown);
    eventRoot.addEventListener('pointermove', onPointerMove);
    eventRoot.addEventListener('pointerup', onPointerUp);
    eventRoot.addEventListener('pointercancel', onPointerCancel);
    cardElement.addEventListener('keydown', onKeyDown);

    if (simulation) render(1);
    startLoop();

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver?.disconnect();
      motionQuery.removeEventListener('change', onMotionChange);
      eventRoot.removeEventListener('pointerdown', onPointerDown);
      eventRoot.removeEventListener('pointermove', onPointerMove);
      eventRoot.removeEventListener('pointerup', onPointerUp);
      eventRoot.removeEventListener('pointercancel', onPointerCancel);
      cardElement.removeEventListener('keydown', onKeyDown);
    };
  }, [heroRef]);

  return {
    columnRef,
    stageRef,
    canvasRef,
    cardRef,
    tiltRef,
    glareRef,
    flipped,
  };
}
