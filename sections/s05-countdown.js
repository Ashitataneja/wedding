// S05 Countdown: days, hours and minutes to the guest's next event. Tap the sun or moon to swap them along their arc.
import { layer, el } from '../src/core/assets.js';
import { gsap, reduced } from '../src/core/motion.js';
import { content, nextEvent, guestEvents, formatDate, eventStart } from '../src/core/guest.js';
import { sound } from '../src/core/sound.js';

const ARC = { cx: 50, cy: 30, rx: 40, ry: 12 }; // in % of the art box
const PANELS = [19, 50, 81]; // centres of the three cream panels, % of frame width

export function initS05({ art, parrot }) {
  const c = content.copy;
  layer(art, 'S05_bg', { l: 0, t: 0, w: 100, alt: '' });
  const sky = el('div', 'sky-warm', art, { 'aria-hidden': 'true' });

  // count down to the wedding day itself (the main day); a guest who is not
  // invited to it, or a visit after it, gets their next event instead
  const ev = guestEvents().find((e) => e.id === 'wedding' && eventStart(e) > Date.now()) || nextEvent();
  el('h2', 'heading outlined s05-title', art, { text: c.countdown_title });
  const sub = el('p', 'note outlined s05-sub', art, { text: ev ? `${ev.name} · ${formatDate(ev)}` : c.countdown_after });

  // sun and moon share one arc; one is up, the other waits below the horizon
  const bodies = {
    sun: layer(art, 'S05_sun', { cx: 0, cy: 0, w: 20, button: true, label: 'Tap the sun to bring out the moon', cls: 'tappable sky-body' }),
    moon: layer(art, 'S05_moon', { cx: 0, cy: 0, w: 17, button: true, label: 'Tap the moon to bring out the sun', cls: 'tappable sky-body' }),
  };
  const place = (b, a) => {
    // a: 0 = rising on the left horizon, 0.5 = overhead, 1 = set on the right
    const th = Math.PI * (1 - a);
    // transforms only: x/y in pixels from the art box's top-left corner
    gsap.set(b, {
      left: 0, top: 0, xPercent: -50, yPercent: -50,
      x: ((ARC.cx + ARC.rx * Math.cos(th)) / 100) * art.offsetWidth,
      y: ((ARC.cy - ARC.ry * Math.sin(th)) / 100) * art.offsetHeight,
      rotation: (a - 0.5) * 40,
    });
  };
  const hour = Number(new Date().toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }));
  let busy = false;
  let up = hour >= 6 && hour < 18 ? 'sun' : 'moon';
  const state = { sun: up === 'sun' ? 0.5 : 0, moon: up === 'moon' ? 0.5 : 0 };
  place(bodies.sun, state.sun);
  place(bodies.moon, state.moon);
  gsap.set(bodies[up === 'sun' ? 'moon' : 'sun'], { autoAlpha: 0 });
  gsap.set(sky, { opacity: up === 'sun' ? 1 : 0 });
  new ResizeObserver(() => !busy && (place(bodies.sun, up === 'sun' ? 0.5 : 0), place(bodies.moon, up === 'moon' ? 0.5 : 0))).observe(art);

  // the frame with three live numbers
  const frame = layer(art, 'S05_frame', { cx: 50, cy: 58, w: 86, alt: '' });
  const units = [
    ['days', c.days],
    ['hours', c.hours],
    ['minutes', c.minutes],
  ].map(([k, label], i) => {
    const cell = el('div', 'count-cell', frame);
    cell.style.left = PANELS[i] + '%';
    const n = el('span', 'count-num', cell, { text: '00' });
    el('span', 'count-label', cell, { text: label });
    return { k, n, v: -1 };
  });
  frame.setAttribute('role', 'timer');
  frame.setAttribute('aria-live', 'off');

  const secs = el('p', 'note outlined count-secs', art, { 'aria-hidden': 'true' });
  const secNum = el('span', 'sec-num', secs);
  el('span', '', secs, { text: ` ${c.seconds}` });
  secs.prepend(document.createTextNode(`${c.and} `));
  if (!ev) secs.hidden = true;
  function tick() {
    if (!ev) return;
    let ms = Math.max(0, eventStart(ev) - Date.now());
    const d = Math.floor(ms / 864e5);
    ms -= d * 864e5;
    const h = Math.floor(ms / 36e5);
    ms -= h * 36e5;
    const m = Math.floor(ms / 6e4);
    ms -= m * 6e4;
    const sec = Math.floor(ms / 1000);
    secNum.textContent = String(sec).padStart(2, '0');
    if (!reduced) gsap.fromTo(secNum, { y: -3, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.35, ease: 'power2.out' });
    const vals = { days: d, hours: h, minutes: m };
    units.forEach((u) => {
      const v = vals[u.k];
      if (v === u.v) return;
      const first = u.v < 0;
      u.v = v;
      const txt = String(v).padStart(2, '0');
      if (first || reduced) return (u.n.textContent = txt);
      // flip-card turnover: the old number tips back, the new one drops in
      gsap.timeline()
        .to(u.n, { rotationX: -90, opacity: 0.3, duration: 0.22, ease: 'power2.in', transformPerspective: 300 })
        .call(() => (u.n.textContent = txt))
        .fromTo(u.n, { rotationX: 90 }, { rotationX: 0, opacity: 1, duration: 0.45, ease: 'back.out(2)' });
    });
    frame.setAttribute('aria-label', `${d} days, ${h} hours and ${m} minutes to go`);
  }
  tick();
  setInterval(tick, 1000);

  // idle: the body in the sky breathes softly, rays turn slowly
  const idle = {
    sun: reduced ? null : gsap.to(bodies.sun.firstChild, { rotation: 360, duration: 60, ease: 'none', repeat: -1 }),
    moon: reduced ? null : gsap.to(bodies.moon.firstChild, { y: -4, duration: 2.6, yoyo: true, repeat: -1, ease: 'sine.inOut' }),
  };

  function swap() {
    if (busy) return;
    busy = true;
    const out = up, inn = up === 'sun' ? 'moon' : 'sun';
    up = inn;
    sound.play('chime', { rate: inn === 'sun' ? 1.2 : 0.8, volume: 0.6 });
    const D = reduced ? 0.01 : 1.8;
    const o = { a: 0.5 }, i = { a: 0 };
    gsap.set(bodies[inn], { autoAlpha: 1 });
    // the one overhead sinks to the right, the other rises from the left, like a day passing
    gsap.to(o, { a: 1.08, duration: D, ease: 'power1.in', onUpdate: () => place(bodies[out], o.a), onComplete: () => gsap.set(bodies[out], { autoAlpha: 0 }) });
    gsap.fromTo(bodies[out], { opacity: 1 }, { opacity: 0, duration: D * 0.35, delay: D * 0.65 });
    gsap.fromTo(bodies[inn], { opacity: 0 }, { opacity: 1, duration: D * 0.35 });
    gsap.to(i, { a: 0.5, duration: D * 1.1, ease: 'power2.out', delay: D * 0.15, onUpdate: () => place(bodies[inn], i.a), onComplete: () => (busy = false) });
    gsap.to(sky, { opacity: inn === 'sun' ? 1 : 0, duration: D * 1.2, ease: 'sine.inOut' });
  }
  bodies.sun.addEventListener('click', swap);
  bodies.moon.addEventListener('click', swap);
  return { sub };
}
