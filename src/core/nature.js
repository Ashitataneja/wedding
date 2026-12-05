// Natural motion helpers: real-ish physics instead of straight tweens.
import { gsap, reduced, rand } from './motion.js';
import { src, el } from './assets.js';
import rects from '../petal-rects.json';

/* ---------------------------------------------------------------- petals --
   One full-screen canvas. Each petal is thrown up, then gravity and air drag
   take over: it slows to a gentle terminal speed, sways side to side and
   flips over as it tumbles, like a real petal. */
let canvas, ctx, sheet, dpr = 1, raf = 0, last = 0;
const parts = [];

function ensureCanvas() {
  if (canvas) return;
  canvas = el('canvas', 'petal-canvas', document.body, { 'aria-hidden': 'true' });
  ctx = canvas.getContext('2d');
  sheet = new Image();
  sheet.src = src('S01_petal_sheet');
  const size = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
  };
  size();
  window.addEventListener('resize', size);
}

/** Petal shower from a point in viewport pixels. */
export function petals(x, y, { count = 28, power = 1, spread = 1, size = 1 } = {}) {
  if (reduced || !rects.length) return;
  ensureCanvas();
  const base = Math.min(innerWidth, 480) * 0.05 * size;
  for (let i = 0; i < count; i++) {
    const r = rects[(Math.random() * rects.length) | 0];
    const k = base / Math.max(r[2], r[3]) * rand(0.7, 1.25);
    const a = rand(-Math.PI * 0.95, -Math.PI * 0.05); // mostly upward
    const speed = rand(180, 520) * power;
    parts.push({
      r, w: r[2] * k, h: r[3] * k,
      x: x + rand(-10, 10), y: y + rand(-10, 10),
      vx: Math.cos(a) * speed * spread, vy: Math.sin(a) * speed,
      rot: rand(0, Math.PI * 2), vr: rand(-4, 4),
      flip: rand(0, 6.28), vf: rand(3, 7),
      sway: rand(0, 6.28), swayAmp: rand(18, 46),
      t: 0, ttl: rand(2.6, 3.8),
    });
  }
  if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
}

function tick(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.t += dt;
    p.vy += 520 * dt; // gravity
    const drag = 2.4 * dt; // air drag: petals reach a slow terminal speed
    p.vx -= p.vx * drag;
    p.vy -= p.vy * drag;
    p.x += (p.vx + Math.sin(p.sway + p.t * 2.6) * p.swayAmp) * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    const fade = Math.min(1, (p.ttl - p.t) / 0.7);
    if (fade <= 0 || p.y > innerHeight + 40) {
      parts.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = fade;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(1, Math.cos(p.flip + p.t * p.vf)); // 3D tumble
    ctx.drawImage(sheet, p.r[0], p.r[1], p.r[2], p.r[3], -p.w / 2, -p.h / 2, p.w, p.h);
  }
  ctx.globalAlpha = 1;
  if (parts.length) raf = requestAnimationFrame(tick);
  else {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    raf = 0;
  }
}

/** Petals from the centre of an element. */
export function petalsFrom(target, opts) {
  const r = target.getBoundingClientRect();
  petals(r.left + r.width / 2, r.top + r.height / 2, opts);
}

/* ---------------------------------------------------------------- swing ---
   A damped pendulum: big first swing, each one smaller and the same speed. */
export function swing(target, { amp = 20, freq = 1.5, damp = 2.2, origin = '50% 4%' } = {}) {
  gsap.killTweensOf(target, 'rotation');
  if (reduced) return gsap.fromTo(target, { rotation: amp / 3 }, { rotation: 0, duration: 0.3 });
  gsap.set(target, { transformOrigin: origin });
  const p = { t: 0 };
  const dur = 4.6 / damp;
  return gsap.to(p, {
    t: dur,
    duration: dur,
    ease: 'none',
    onUpdate: () => gsap.set(target, { rotation: amp * Math.exp(-damp * p.t) * Math.sin(Math.PI * 2 * freq * p.t) }),
    onComplete: () => gsap.set(target, { rotation: 0 }),
  });
}

/** Slow idle sway, like a garland or a bush in a breeze. */
export function sway(target, { amp = 2, period = 3.2, origin = '50% 0%', x = 0 } = {}) {
  if (reduced) return null;
  gsap.set(target, { transformOrigin: origin, rotation: -amp });
  return gsap.to(target, {
    rotation: amp, x, duration: period / 2 * rand(0.85, 1.15), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: rand(0, 1),
  });
}

/* ----------------------------------------------------------------- flame --
   Light a diya (frames: off, on, flicker). The two flame frames cross-fade
   at random 150-400 ms and a soft glow breathes behind them. */
export function lightDiya(diya) {
  const [, on, flick] = diya.children;
  diya.show(1);
  const glow = el('div', 'glow', diya);
  if (reduced) return;
  gsap.fromTo(glow, { opacity: 0, scale: 0.4 }, { opacity: 0.9, scale: 1, duration: 0.6, ease: 'power2.out' });
  gsap.fromTo(diya, { scale: 1.06 }, { scale: 1, duration: 0.8, ease: 'elastic.out(1, 0.5)' });
  flick.classList.remove('off');
  gsap.set(flick, { opacity: 0 });
  const step = () => {
    gsap.to(flick, { opacity: Math.random() < 0.5 ? 1 : 0, duration: rand(0.08, 0.16), ease: 'sine.inOut' });
    gsap.to(glow, { opacity: rand(0.6, 1), scale: rand(0.92, 1.08), duration: rand(0.15, 0.4), ease: 'sine.inOut' });
    gsap.delayedCall(rand(0.15, 0.4), step);
  };
  step();
  return on;
}

/* ---------------------------------------------------------------- falling -
   Something light falling into place: it drifts side to side less and less,
   turns, and settles softly instead of bouncing. */
export function fallInto(target, { from = 400, duration = 1.3, swayX = 20, spin = 140, delay = 0, onLand } = {}) {
  const p = { t: 0 };
  const turns = rand(1.2, 2);
  const endRot = rand(-12, 12);
  const startRot = endRot + rand(-spin, spin);
  const phase = rand(0, 6.28);
  gsap.set(target, { visibility: 'visible', y: -from, rotation: startRot });
  return gsap
    .timeline({ delay })
    .to(p, {
      t: 1,
      duration,
      ease: 'none',
      onUpdate() {
        const t = p.t;
        // ease-in then near-constant speed: light things reach terminal velocity
        const fall = t < 0.35 ? (t / 0.35) ** 2 * 0.25 : 0.25 + ((t - 0.35) / 0.65) * 0.75;
        const life = 1 - t;
        gsap.set(target, {
          y: -from * (1 - fall),
          x: Math.sin(phase + t * Math.PI * 2 * turns) * swayX * life,
          rotation: endRot + (startRot - endRot) * life * life,
          scaleX: 1 - 0.18 * Math.abs(Math.sin(phase + t * 9)) * life, // tumbling
        });
      },
    })
    .call(() => onLand && onLand())
    .fromTo(target, { scaleY: 0.9, scaleX: 1.06 }, { scaleY: 1, scaleX: 1, duration: 0.5, ease: 'elastic.out(1, 0.45)' });
}
