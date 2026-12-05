// E2 Mehendi: paint the henna onto the hand with your finger, then find "P & P".
import { layer, frames, el, src } from '../src/core/assets.js';
import { gsap, reduced } from '../src/core/motion.js';
import { sound } from '../src/core/sound.js';
import { content } from '../src/core/guest.js';
import { petalsFrom, swing, sway } from '../src/core/nature.js';

const HAND = { cx: 46, t: 31, w: 42 };
const PALM = { x: 0.5, y: 0.54 }; // centre of the empty circle in the palm, as a fraction of the hand image
const DONE_AT = 0.7;

export function initE2({ art, parrot }) {
  const c = content.copy;
  layer(art, 'E2_bg', { l: 0, t: 0, w: 100, alt: '' });

  const title = el('div', 'panel e-title e2-title', art);
  el('h2', 'heading', title, { text: c.mehendi_title });
  el('p', 'note', title, { text: c.mehendi_hint });

  const cone = layer(art, 'E2_cone', { l: 7, t: 24, w: 14, alt: '' });
  sway(cone.firstChild, { amp: 3, period: 3, origin: '80% 10%' });
  const couple = frames(art, ['E2_couple', 'E2_couple_found'], { l: 57, t: 5, w: 38, alt: `${content.couple.bride} and ${content.couple.groom} showing their mehendi` });
  const found = el('p', 'found outlined', art, { text: c.mehendi_found });
  gsap.set(found, { autoAlpha: 0 });

  const dholak = frames(art, ['E2_dholak', 'E2_dholak_hit'], { cx: 19, cy: 73, w: 32, button: true, label: 'Play the dholak', cls: 'tappable' });
  gsap.set(dholak, { rotation: -12 });
  const bangles = layer(art, 'E2_bangles', { cx: 82, cy: 80, w: 21, button: true, label: 'Clink the bangles', cls: 'tappable' });

  // --- the hand: plain image, with a canvas on top that paints the henna in
  const hand = layer(art, 'E2_hand_plain', { ...HAND, alt: 'An open hand waiting for mehendi' });
  const canvas = el('canvas', 'henna', hand, { 'aria-label': 'Draw on the hand to apply mehendi', role: 'img' });
  const pp = el('button', 'pp', hand, { type: 'button', text: 'P & P', 'aria-label': 'Hidden initials P and P. Tap to find them' });
  pp.style.left = PALM.x * 100 + '%';
  pp.style.top = PALM.y * 100 + '%';
  gsap.set(pp, { autoAlpha: 0 });
  const henna = new Image();
  henna.src = src('E2_hand_mehendi');
  const ctx = canvas.getContext('2d');
  const mask = document.createElement('canvas');
  const mctx = mask.getContext('2d');
  const probe = document.createElement('canvas');
  probe.width = 48;
  probe.height = 96;
  const pctx = probe.getContext('2d', { willReadFrequently: true });
  let handCells = null;
  let revealed = 0;
  let finished = false;
  let dirty = false;

  function size() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(hand.offsetWidth * dpr), h = Math.round(hand.offsetHeight * dpr);
    if (!w || (canvas.width === w && canvas.height === h)) return;
    const old = mask.width ? mask : null;
    const keep = old && document.createElement('canvas');
    if (keep) {
      keep.width = old.width;
      keep.height = old.height;
      keep.getContext('2d').drawImage(old, 0, 0);
    }
    canvas.width = mask.width = w;
    canvas.height = mask.height = h;
    if (keep) mctx.drawImage(keep, 0, 0, w, h);
    dirty = true;
    draw();
  }
  function draw() {
    if (!dirty || !henna.complete) return;
    dirty = false;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(mask, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(henna, 0, 0, canvas.width, canvas.height);
  }
  // soft round brush, interpolated so fast strokes stay continuous
  let lastPt = null;
  function brush(x, y) {
    const r = mask.width * 0.1;
    const pts = [];
    if (lastPt) {
      const d = Math.hypot(x - lastPt[0], y - lastPt[1]);
      const n = Math.ceil(d / (r * 0.3));
      for (let i = 1; i <= n; i++) pts.push([lastPt[0] + ((x - lastPt[0]) * i) / n, lastPt[1] + ((y - lastPt[1]) * i) / n]);
    } else pts.push([x, y]);
    lastPt = [x, y];
    for (const [px, py] of pts) {
      const g = mctx.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, 'rgba(0,0,0,0.9)');
      g.addColorStop(0.6, 'rgba(0,0,0,0.5)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.arc(px, py, r, 0, Math.PI * 2);
      mctx.fill();
    }
    dirty = true;
  }
  function measure() {
    if (!handCells) {
      pctx.clearRect(0, 0, 48, 96);
      pctx.drawImage(henna, 0, 0, 48, 96);
      const a = pctx.getImageData(0, 0, 48, 96).data;
      handCells = [];
      for (let i = 3; i < a.length; i += 4) if (a[i] > 128) handCells.push(i);
    }
    pctx.clearRect(0, 0, 48, 96);
    pctx.drawImage(mask, 0, 0, 48, 96);
    const m = pctx.getImageData(0, 0, 48, 96).data;
    let on = 0;
    for (const i of handCells) if (m[i] > 110) on++;
    revealed = on / handCells.length;
    const pi = (Math.round(PALM.y * 96) * 48 + Math.round(PALM.x * 48)) * 4 + 3;
    gsap.to(pp, { autoAlpha: Math.min(1, m[pi] / 200), duration: 0.3 });
    if (revealed >= DONE_AT) complete();
  }
  function complete() {
    if (finished) return;
    finished = true;
    // the rest of the henna blooms out from the palm
    const p = { r: 0 };
    const cx = mask.width * PALM.x, cy = mask.height * PALM.y;
    gsap.to(p, {
      r: Math.hypot(mask.width, mask.height),
      duration: reduced ? 0.2 : 1.1,
      ease: 'power2.inOut',
      onUpdate: () => {
        const g = mctx.createRadialGradient(cx, cy, p.r * 0.6, cx, cy, p.r);
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        mctx.fillStyle = g;
        mctx.fillRect(0, 0, mask.width, mask.height);
        dirty = true;
        draw();
      },
    });
    gsap.to(pp, { autoAlpha: 1, duration: 0.6, delay: 0.6 });
    gsap.fromTo(pp, { scale: 1 }, { scale: 1.15, duration: 0.6, yoyo: true, repeat: 3, delay: 1.2, ease: 'sine.inOut' });
  }

  let painting = false;
  let measureT = 0;
  const local = (e) => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * mask.width, ((e.clientY - r.top) / r.height) * mask.height];
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (finished) return;
    size();
    painting = true;
    lastPt = null;
    canvas.setPointerCapture(e.pointerId);
    brush(...local(e));
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!painting) return;
    brush(...local(e));
    if (performance.now() - measureT > 200) {
      measureT = performance.now();
      requestAnimationFrame(measure);
    }
  });
  const up = () => {
    if (!painting) return;
    painting = false;
    measure();
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  gsap.ticker.add(draw);
  new ResizeObserver(size).observe(hand);
  henna.onload = () => {
    size();
    dirty = true;
  };
  // keyboard / no-touch fallback: tapping the hint fills it in
  const fill = el('button', 'mini-skip', art, { type: 'button', text: c.mehendi_skip });
  fill.addEventListener('click', () => {
    size();
    complete();
    fill.remove();
  });

  pp.addEventListener('click', () => {
    couple.fade(1, 0.3);
    petalsFrom(couple, { count: 32 });
    sound.play('chime', { rate: 1.25 });
    gsap.fromTo(found, { autoAlpha: 0, scale: 0.6, rotation: -8 }, { autoAlpha: 1, scale: 1, rotation: -4, duration: 0.7, ease: 'elastic.out(1, 0.5)' });
  });

  // --- dholak and bangles --------------------------------------------------
  dholak.addEventListener('click', () => {
    sound.play('dholak');
    dholak.fade(1, 0.06);
    gsap
      .timeline()
      .to(dholak, { y: -art.offsetHeight * 0.025, scaleX: 1.04, scaleY: 0.96, duration: 0.12, ease: 'power2.out' })
      .to(dholak, { y: 0, scaleX: 1, scaleY: 1, duration: 0.7, ease: 'bounce.out' })
      .call(() => dholak.fade(0, 0.2), null, 0.5);
  });
  bangles.addEventListener('click', () => {
    sound.play('chime', { rate: 1.9, volume: 0.5 });
    setTimeout(() => sound.play('chime', { rate: 2.2, volume: 0.4 }), 90);
    swing(bangles.firstChild, { amp: 9, freq: 3.2, damp: 3.2, origin: '50% 100%' });
  });

  parrot.guide(hand, 0.98, 0.05);
}
