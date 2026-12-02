import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

type Particle = {
  x: number;
  y: number;
  oldX: number;
  oldY: number;
  pinned?: boolean;
};

type Constraint = {
  a: Particle;
  b: Particle;
  length: number;
  stiffness: number;
  maxLength?: number;
};

type TwistParticle = {
  angle: number;
  oldAngle: number;
};

type DragTarget =
  | { kind: 'card'; u: number; v: number }
  | { kind: 'rope'; index: number };

type PointerDrag = {
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  startedAt: number;
  maxDistance: number;
  target: DragTarget;
  captureElement: HTMLElement;
};

type Simulation = {
  rope: Particle[];
  twist: TwistParticle[];
  card: [Particle, Particle, Particle, Particle];
  ropeConstraints: Constraint[];
  cardConstraints: Constraint[];
  attachmentConstraints: Constraint[];
  width: number;
  worldHeight: number;
  scale: number;
  cardWidth: number;
  cardHeight: number;
};

type LanyardRefs = {
  heroRef: RefObject<HTMLElement | null>;
};

const ROPE_PARTICLE_COUNT = 9;
const ROPE_SEGMENT_COUNT = ROPE_PARTICLE_COUNT - 1;
const ROPE_REST_LENGTH = 34;
const CARD_WIDTH = 300;
const CARD_HEIGHT = 430;
const FIXED_STEP = 1 / 60;
const MAX_STEPS_PER_FRAME = 5;
const GRAVITY = 1400;
const DAMPING = 0.992;
const WALL_RESTITUTION = 0.4;
const MAX_ROPE_STRETCH = 2.4;

const makeParticle = (x: number, y: number, pinned = false): Particle => ({
  x,
  y,
  oldX: x,
  oldY: y,
  pinned,
});

function solveConstraint(constraint: Constraint): void {
  const { a, b, length, stiffness, maxLength } = constraint;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const currentLength = Math.hypot(dx, dy);
  if (currentLength < 0.0001) return;

  const isOverstretched = maxLength !== undefined && currentLength > maxLength;
  const targetLength =
    maxLength !== undefined && currentLength > maxLength ? maxLength : length;
  const correction = currentLength - targetLength;
  const strength = isOverstretched ? 0.35 : stiffness;
  const inverseA = a.pinned ? 0 : 1;
  const inverseB = b.pinned ? 0 : 1;
  const inverseTotal = inverseA + inverseB;
  if (inverseTotal === 0) return;

  const offsetX = (dx / currentLength) * correction * strength;
  const offsetY = (dy / currentLength) * correction * strength;
  a.x += offsetX * (inverseA / inverseTotal);
  a.y += offsetY * (inverseA / inverseTotal);
  b.x -= offsetX * (inverseB / inverseTotal);
  b.y -= offsetY * (inverseB / inverseTotal);
}

function constrainAxis(
  particle: Particle,
  axis: 'x' | 'y',
  minimum: number,
  maximum: number,
): void {
  const previousAxis = axis === 'x' ? 'oldX' : 'oldY';
  const value = particle[axis];
  if (value < minimum) {
    const velocity = value - particle[previousAxis];
    particle[axis] = minimum;
    particle[previousAxis] = minimum - Math.abs(velocity) * WALL_RESTITUTION;
  } else if (value > maximum) {
    const velocity = value - particle[previousAxis];
    particle[axis] = maximum;
    particle[previousAxis] = maximum + Math.abs(velocity) * WALL_RESTITUTION;
  }
}

function cardAngle(card: Simulation['card']): number {
  return Math.atan2(card[1].y - card[0].y, card[1].x - card[0].x);
}

function getCardPoint(
  card: Simulation['card'],
  u: number,
  v: number,
): { x: number; y: number } {
  const weights = [
    (1 - u) * (1 - v),
    u * (1 - v),
    u * v,
    (1 - u) * v,
  ];

  return card.reduce(
    (point, corner, index) => ({
      x: point.x + corner.x * weights[index],
      y: point.y + corner.y * weights[index],
    }),
    { x: 0, y: 0 },
  );
}

function angleDifference(from: number, to: number): number {
  let difference = (to - from + Math.PI) % (Math.PI * 2);
  if (difference < 0) difference += Math.PI * 2;
  return difference - Math.PI;
}

type RibbonSample = {
  x: number;
  y: number;
  angle: number;
};

function sampleRibbon(rope: Particle[], twist: TwistParticle[]): RibbonSample[] {
  const samples: RibbonSample[] = [];
  const subdivisions = 8;

  for (let segment = 0; segment < rope.length - 1; segment += 1) {
    const p0 = rope[Math.max(0, segment - 1)];
    const p1 = rope[segment];
    const p2 = rope[segment + 1];
    const p3 = rope[Math.min(rope.length - 1, segment + 2)];
    const twistDelta = angleDifference(twist[segment].angle, twist[segment + 1].angle);

    for (let step = 0; step < subdivisions; step += 1) {
      const t = step / subdivisions;
      const t2 = t * t;
      const t3 = t2 * t;
      const interpolate = (a: number, b: number, c: number, d: number): number =>
        0.5 * (
          2 * b +
          (-a + c) * t +
          (2 * a - 5 * b + 4 * c - d) * t2 +
          (-a + 3 * b - 3 * c + d) * t3
        );

      samples.push({
        x: interpolate(p0.x, p1.x, p2.x, p3.x),
        y: interpolate(p0.y, p1.y, p2.y, p3.y),
        angle: twist[segment].angle + twistDelta * t,
      });
    }
  }

  const lastRopePoint = rope[rope.length - 1];
  const lastTwist = twist[twist.length - 1];
  samples.push({ x: lastRopePoint.x, y: lastRopePoint.y, angle: lastTwist.angle });
  return samples;
}

function drawRibbon(
  ctx: CanvasRenderingContext2D,
  rope: Particle[],
  twist: TwistParticle[],
  scale: number,
): void {
  const samples = sampleRibbon(rope, twist);
  const upper: { x: number; y: number }[] = [];
  const lower: { x: number; y: number }[] = [];

  samples.forEach((sample, index) => {
    const previous = samples[Math.max(0, index - 1)];
    const next = samples[Math.min(samples.length - 1, index + 1)];
    const tangentX = next.x - previous.x;
    const tangentY = next.y - previous.y;
    const tangentLength = Math.max(0.0001, Math.hypot(tangentX, tangentY));
    const normalX = -tangentY / tangentLength;
    const normalY = tangentX / tangentLength;
    const visibleWidth = 22 * scale * (0.14 + 0.86 * Math.abs(Math.cos(sample.angle)));
    const halfWidth = visibleWidth / 2;
    upper.push({ x: sample.x + normalX * halfWidth, y: sample.y + normalY * halfWidth });
    lower.push({ x: sample.x - normalX * halfWidth, y: sample.y - normalY * halfWidth });
  });

  for (let index = 0; index < samples.length - 1; index += 1) {
    const phase = (samples[index].angle + samples[index + 1].angle) / 2;
    const gradient = ctx.createLinearGradient(
      upper[index].x,
      upper[index].y,
      lower[index + 1].x,
      lower[index + 1].y,
    );
    if (Math.cos(phase) >= 0) {
      gradient.addColorStop(0, '#393a3d');
      gradient.addColorStop(0.45, '#151618');
      gradient.addColorStop(1, '#080808');
    } else {
      gradient.addColorStop(0, '#080808');
      gradient.addColorStop(0.55, '#17181a');
      gradient.addColorStop(1, '#414246');
    }

    ctx.beginPath();
    ctx.moveTo(upper[index].x, upper[index].y);
    ctx.lineTo(upper[index + 1].x, upper[index + 1].y);
    ctx.lineTo(lower[index + 1].x, lower[index + 1].y);
    ctx.lineTo(lower[index].x, lower[index].y);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = Math.max(0.35, 0.65 * scale);
    ctx.stroke();
  }

  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.font = `700 ${7 * scale}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let distanceSinceLabel = 0;
  const labelSpacing = 90 * scale;
  for (let index = 0; index < samples.length - 1; index += 1) {
    const from = samples[index];
    const to = samples[index + 1];
    const segmentLength = Math.hypot(to.x - from.x, to.y - from.y);
    distanceSinceLabel += segmentLength;
    if (distanceSinceLabel < labelSpacing) continue;

    const angle = Math.atan2(to.y - from.y, to.x - from.x) +
      (Math.cos((from.angle + to.angle) / 2) < 0 ? Math.PI : 0);
    ctx.save();
    ctx.translate((from.x + to.x) / 2, (from.y + to.y) / 2);
    ctx.rotate(angle);
    ctx.fillText('DHRUV MEHTA', 0, 0);
    ctx.restore();
    distanceSinceLabel = 0;
  }
  ctx.restore();
}

function drawClasp(
  ctx: CanvasRenderingContext2D,
  rope: Particle[],
  scale: number,
): void {
  const clasp = rope[rope.length - 1];
  const previous = rope[rope.length - 2];
  const angle = Math.atan2(clasp.y - previous.y, clasp.x - previous.x) - Math.PI / 2;

  ctx.save();
  ctx.translate(clasp.x, clasp.y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.arc(0, -8 * scale, 5 * scale, 0, Math.PI * 2);
  ctx.strokeStyle = '#bfc3c8';
  ctx.lineWidth = 2 * scale;
  ctx.stroke();

  const metal = ctx.createLinearGradient(-9 * scale, 0, 9 * scale, 0);
  metal.addColorStop(0, '#686d73');
  metal.addColorStop(0.45, '#e3e5e8');
  metal.addColorStop(1, '#747980');
  ctx.fillStyle = metal;
  ctx.beginPath();
  ctx.roundRect(-9 * scale, -2 * scale, 18 * scale, 26 * scale, 5 * scale);
  ctx.fill();
  ctx.strokeStyle = 'rgba(35, 38, 42, 0.8)';
  ctx.lineWidth = 1 * scale;
  ctx.stroke();
  ctx.restore();
}

export default function useLanyardPhysics({ heroRef }: LanyardRefs) {
  const columnRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const flippedRef = useRef(false);
  const dragRef = useRef<PointerDrag | null>(null);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    const hero = heroRef.current;
    const column = columnRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const cardElement = cardRef.current;
    if (!column || !stage || !canvas || !cardElement) return;
    const eventRoot = hero ?? column;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to create the lanyard canvas context.');

    let visible = false;
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;
    let frameId = 0;
    let lastTimestamp = 0;
    let accumulator = 0;
    let pixelRatio = window.devicePixelRatio || 1;
    let simulation: Simulation | null = null;
    let stageWidth = 0;
    let stageHeight = 0;

    const flipCard = () => {
      flippedRef.current = !flippedRef.current;
      setFlipped(flippedRef.current);
    };

    const updateCardTransform = () => {
      if (!simulation || !cardElement) return;
      const topLeft = simulation.card[0];
      const angle = cardAngle(simulation.card);
      const shadowOffset = Math.sin(angle) * 18;
      cardElement.style.transform = `translate3d(${topLeft.x}px, ${topLeft.y}px, 0) rotate(${angle}rad)`;
      cardElement.style.setProperty('--lanyard-shadow-x', `${shadowOffset}px`);
      cardElement.style.setProperty('--lanyard-glare-angle', `${135 + angle * 20}deg`);
      cardElement.style.setProperty('--lanyard-scale', String(simulation.scale));
      cardElement.style.width = `${simulation.cardWidth}px`;
      cardElement.style.height = `${simulation.cardHeight}px`;
    };

    const render = () => {
      if (!simulation) return;
      const { rope, scale, worldHeight, width } = simulation;
      ctx.clearRect(0, 0, width, worldHeight);
      drawRibbon(ctx, rope, simulation.twist, scale);
      drawClasp(ctx, rope, scale);
      updateCardTransform();
    };

    const createSimulation = (width: number, height: number): void => {
      if (width <= 0 || height <= 0) return;

      stageWidth = width;
      stageHeight = height;
      pixelRatio = window.devicePixelRatio || 1;
      const scale = window.innerWidth < 640 ? 260 / CARD_WIDTH : 1;
      const cardWidth = CARD_WIDTH * scale;
      const cardHeight = CARD_HEIGHT * scale;
      const restLength = ROPE_REST_LENGTH * scale;
      const worldHeight = Math.max(
        height,
        Math.ceil(ROPE_SEGMENT_COUNT * restLength + cardHeight + 40),
      );
      const backingWidth = Math.round(width * pixelRatio);
      const backingHeight = Math.round(worldHeight * pixelRatio);

      canvas.width = backingWidth;
      canvas.height = backingHeight;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${worldHeight}px`;
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      column.style.setProperty('--lanyard-world-height', `${worldHeight}px`);

      const anchorPosition = window.innerWidth >= 1024 ? width * 0.82 : width / 2;
      column.style.setProperty('--lanyard-anchor-x', `${anchorPosition}px`);
      const anchorY = -24;
      const rope = Array.from({ length: ROPE_PARTICLE_COUNT }, (_, index) =>
        makeParticle(anchorPosition, anchorY + index * restLength, index === 0),
      );
      const twist = Array.from({ length: ROPE_PARTICLE_COUNT }, () => ({
        angle: 0,
        oldAngle: 0,
      }));
      const clasp = rope[rope.length - 1];
      const restingTopY = clasp.y + 14 * scale;
      column.style.setProperty(
        '--lanyard-caption-y',
        `${restingTopY + cardHeight + 24 * scale}px`,
      );
      const initialTopY = reducedMotion ? restingTopY : restingTopY - 160 * scale;
      const initialAngle = reducedMotion ? (3 * Math.PI) / 180 : 0.06;
      const halfWidth = cardWidth / 2;
      const cos = Math.cos(initialAngle);
      const sin = Math.sin(initialAngle);
      const cardCenterX = anchorPosition;
      const cardCenterY = initialTopY;
      const card: Simulation['card'] = [
        makeParticle(cardCenterX - halfWidth * cos, cardCenterY - halfWidth * sin),
        makeParticle(cardCenterX + halfWidth * cos, cardCenterY + halfWidth * sin),
        makeParticle(
          cardCenterX + halfWidth * cos - cardHeight * sin,
          cardCenterY + halfWidth * sin + cardHeight * cos,
        ),
        makeParticle(
          cardCenterX - halfWidth * cos - cardHeight * sin,
          cardCenterY - halfWidth * sin + cardHeight * cos,
        ),
      ];

      const ropeConstraints: Constraint[] = [];
      for (let index = 0; index < ROPE_SEGMENT_COUNT; index += 1) {
        ropeConstraints.push({
          a: rope[index],
          b: rope[index + 1],
          length: restLength,
          stiffness: 0.18,
          maxLength: restLength * MAX_ROPE_STRETCH,
        });
      }

      const diagonal = Math.hypot(cardWidth, cardHeight);
      const cardConstraints: Constraint[] = [
        { a: card[0], b: card[1], length: cardWidth, stiffness: 1 },
        { a: card[1], b: card[2], length: cardHeight, stiffness: 1 },
        { a: card[2], b: card[3], length: cardWidth, stiffness: 1 },
        { a: card[3], b: card[0], length: cardHeight, stiffness: 1 },
        { a: card[0], b: card[2], length: diagonal, stiffness: 1 },
        { a: card[1], b: card[3], length: diagonal, stiffness: 1 },
      ];
      const attachmentLength = Math.hypot(cardWidth / 2, 14 * scale);
      const attachmentConstraints: Constraint[] = [
        { a: clasp, b: card[0], length: attachmentLength, stiffness: 1 },
        { a: clasp, b: card[1], length: attachmentLength, stiffness: 1 },
      ];

      simulation = {
        rope,
        twist,
        card,
        ropeConstraints,
        cardConstraints,
        attachmentConstraints,
        width,
        worldHeight,
        scale,
        cardWidth,
        cardHeight,
      };
      cardElement.style.setProperty('--lanyard-scale', String(scale));
      render();
    };

    const applyPointerDrag = (): void => {
      if (!simulation) return;
      const drag = dragRef.current;
      if (!drag) return;

      if (drag.target.kind === 'rope') {
        const particle = simulation.rope[drag.target.index];
        const dx = (drag.x - particle.x) * 0.35;
        const dy = (drag.y - particle.y) * 0.35;
        particle.x += dx;
        particle.y += dy;
        particle.oldX += dx;
        particle.oldY += dy;
        return;
      }

      const current = getCardPoint(simulation.card, drag.target.u, drag.target.v);
      const dx = (drag.x - current.x) * 0.35;
      const dy = (drag.y - current.y) * 0.35;
      const { u, v } = drag.target;
      const weights = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v];
      simulation.card.forEach((corner, index) => {
        const weightedX = dx * weights[index];
        const weightedY = dy * weights[index];
        corner.x += weightedX;
        corner.y += weightedY;
        corner.oldX += weightedX;
        corner.oldY += weightedY;
      });
    };

    const applyClickImpulse = (u: number): void => {
      if (!simulation) return;
      const direction = u < 0.5 ? -1 : 1;
      const center = simulation.card.reduce(
        (point, corner) => ({ x: point.x + corner.x / 4, y: point.y + corner.y / 4 }),
        { x: 0, y: 0 },
      );
      const angularImpulse = 0.035 * direction;
      simulation.card.forEach((corner) => {
        const radiusX = corner.x - center.x;
        const radiusY = corner.y - center.y;
        const velocityX = -radiusY * angularImpulse;
        const velocityY = radiusX * angularImpulse;
        corner.oldX -= velocityX;
        corner.oldY -= velocityY;
      });
    };

    const solveTwist = (): void => {
      if (!simulation) return;
      const twist = simulation.twist;
      for (let index = 1; index < twist.length; index += 1) {
        const particle = twist[index];
        const velocity = (particle.angle - particle.oldAngle) * 0.94;
        particle.oldAngle = particle.angle;
        particle.angle += velocity;
      }

      const claspTwist = twist[twist.length - 1];
      const targetTwist = (flippedRef.current ? Math.PI : 0) + cardAngle(simulation.card) * 0.45;
      claspTwist.angle += angleDifference(claspTwist.angle, targetTwist) * 0.18;

      for (let iteration = 0; iteration < 3; iteration += 1) {
        for (let index = twist.length - 2; index > 0; index -= 1) {
          const current = twist[index];
          const next = twist[index + 1];
          current.angle += angleDifference(current.angle, next.angle) * 0.09;
        }
      }
    };

    const applyWalls = (): void => {
      if (!simulation) return;
      const particles = [...simulation.rope.slice(1), ...simulation.card];
      for (const particle of particles) {
        constrainAxis(particle, 'x', 0, simulation.width);
        constrainAxis(particle, 'y', 0, simulation.worldHeight);
      }
    };

    const step = (): void => {
      if (!simulation) return;
      const particles = [...simulation.rope.slice(1), ...simulation.card];
      for (const particle of particles) {
        const velocityX = (particle.x - particle.oldX) * DAMPING;
        const velocityY = (particle.y - particle.oldY) * DAMPING;
        particle.oldX = particle.x;
        particle.oldY = particle.y;
        particle.x += velocityX;
        particle.y += velocityY + GRAVITY * FIXED_STEP * FIXED_STEP;
      }

      applyPointerDrag();
      for (let iteration = 0; iteration < 16; iteration += 1) {
        if (iteration < 12) {
          for (const constraint of simulation.ropeConstraints) solveConstraint(constraint);
        }
        for (const constraint of simulation.cardConstraints) solveConstraint(constraint);
        for (const constraint of simulation.attachmentConstraints) solveConstraint(constraint);
      }
      applyWalls();
      solveTwist();
    };

    const stopLoop = (): void => {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      lastTimestamp = 0;
      accumulator = 0;
    };

    const runFrame = (timestamp: number): void => {
      frameId = 0;
      if (!visible || reducedMotion || !simulation) return;

      if (lastTimestamp === 0) lastTimestamp = timestamp;
      const elapsed = Math.min((timestamp - lastTimestamp) / 1000, FIXED_STEP * MAX_STEPS_PER_FRAME);
      lastTimestamp = timestamp;
      accumulator += elapsed;

      let steps = 0;
      while (accumulator >= FIXED_STEP && steps < MAX_STEPS_PER_FRAME) {
        step();
        accumulator -= FIXED_STEP;
        steps += 1;
      }

      render();
      frameId = requestAnimationFrame(runFrame);
    };

    const startLoop = (): void => {
      if (visible && !reducedMotion && simulation && frameId === 0) {
        frameId = requestAnimationFrame(runFrame);
      }
    };

    const getLocalPointer = (event: PointerEvent): { x: number; y: number } => {
      const bounds = stage.getBoundingClientRect();
      return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    };

    const onPointerDown = (event: PointerEvent): void => {
      if (!simulation || dragRef.current || event.button !== 0) return;
      const pointer = getLocalPointer(event);
      const target = event.target;
      const isCard = target instanceof Node && cardElement.contains(target);
      let dragTarget: DragTarget | null = null;
      let captureElement: HTMLElement = eventRoot;

      if (isCard) {
        if (target instanceof Element && target.closest('a, button')) return;
        const topLeft = simulation.card[0];
        const angle = cardAngle(simulation.card);
        const dx = pointer.x - topLeft.x;
        const dy = pointer.y - topLeft.y;
        const localX = dx * Math.cos(angle) + dy * Math.sin(angle);
        const localY = -dx * Math.sin(angle) + dy * Math.cos(angle);
        dragTarget = {
          kind: 'card',
          u: flippedRef.current
            ? 1 - Math.max(0, Math.min(1, localX / simulation.cardWidth))
            : Math.max(0, Math.min(1, localX / simulation.cardWidth)),
          v: Math.max(0, Math.min(1, localY / simulation.cardHeight)),
        };
        captureElement = cardElement;
      } else {
        let closestIndex = -1;
          let closestDistance = 24;
        simulation.rope.forEach((particle, index) => {
          if (index === 0) return;
          const particleDistance = Math.hypot(pointer.x - particle.x, pointer.y - particle.y);
          if (particleDistance <= closestDistance) {
            closestIndex = index;
            closestDistance = particleDistance;
          }
        });
        if (closestIndex >= 0) dragTarget = { kind: 'rope', index: closestIndex };
      }

      if (!dragTarget) return;
      event.preventDefault();
      captureElement.setPointerCapture(event.pointerId);
      dragRef.current = {
        pointerId: event.pointerId,
        startX: pointer.x,
        startY: pointer.y,
        x: pointer.x,
        y: pointer.y,
        startedAt: performance.now(),
        maxDistance: 0,
        target: dragTarget,
        captureElement,
      };
    };

    const onPointerMove = (event: PointerEvent): void => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const pointer = getLocalPointer(event);
      drag.x = pointer.x;
      drag.y = pointer.y;
      drag.maxDistance = Math.max(
        drag.maxDistance,
        Math.hypot(pointer.x - drag.startX, pointer.y - drag.startY),
      );
    };

    const finishPointer = (event: PointerEvent, allowFlip: boolean): void => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const pointer = getLocalPointer(event);
      drag.maxDistance = Math.max(
        drag.maxDistance,
        Math.hypot(pointer.x - drag.startX, pointer.y - drag.startY),
      );
      dragRef.current = null;
      if (drag.captureElement.hasPointerCapture(event.pointerId)) {
        drag.captureElement.releasePointerCapture(event.pointerId);
      }
      if (
        allowFlip &&
        drag.target.kind === 'card' &&
        drag.maxDistance < 6 &&
        performance.now() - drag.startedAt < 250
      ) {
        applyClickImpulse(drag.target.u);
        flipCard();
      }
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
        if (visible) startLoop();
        else stopLoop();
      });
      intersectionObserver.observe(hero);
    } else {
      visible = true;
    }

    eventRoot.addEventListener('pointerdown', onPointerDown);
    eventRoot.addEventListener('pointermove', onPointerMove);
    eventRoot.addEventListener('pointerup', onPointerUp);
    eventRoot.addEventListener('pointercancel', onPointerCancel);
    cardElement.addEventListener('keydown', onKeyDown);

    if (simulation) render();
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
    flipped,
  };
}
