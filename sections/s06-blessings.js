// S06 Blessings: the families, diyas lighting one by one as you arrive, two elephants, and a last toran for the parrot.
import { layer, frames, el, src } from '../src/core/assets.js';
import { gsap, ScrollTrigger, reduced, rand } from '../src/core/motion.js';
import { content } from '../src/core/guest.js';
import { sound } from '../src/core/sound.js';
import { petalsFrom, swing } from '../src/core/nature.js';

const DIYAS = [9.5, 29.5, 50, 70.5, 90.5]; // centres of the five arches
const DIYA_Y = 83; // centre of the baked diyas

export function initS06({ art, parrot }) {
  const c = content.copy;
  const f = content.families;
  layer(art, 'S06_bg', { l: 0, t: 0, w: 100, alt: '' });

  // "With the blessings of" only makes sense once a family's names are in
  if (f.bride || f.groom) el('h2', 'heading outlined s06-title', art, { text: c.blessings_title });
  const panel = el('div', 'panel s06-families', art);
  // a family's lines appear only once its names are filled in
  if (f.bride) {
    el('p', 'fam-label', panel, { text: c.bride_family });
    el('p', 'fam-names', panel, { text: f.bride });
  }
  if (f.bride && f.groom) el('span', 'fam-amp', panel, { text: '&', 'aria-hidden': 'true' });
  if (f.groom) {
    el('p', 'fam-label', panel, { text: c.groom_family });
    el('p', 'fam-names', panel, { text: f.groom });
  }
  el('p', 'fam-close', panel, { text: c.blessings_line });
  el('p', 'fam-tag', panel, { text: content.couple.hashtag });

  // the last thing on the page: one tap fills the whole screen with emojis
  const excited = el('button', 'excited-btn tappable', art, { type: 'button', text: c.excited_button });
  excited.addEventListener('click', () => {
    sound.play('chime', { rate: 1.2 });
    emojiStorm();
    if (!reduced) gsap.fromTo(excited, { scale: 0.92 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.4)' });
  });

  // elephants face each other, each one rears up and trumpets when tapped
  const eles = [
    frames(art, ['S06_elephant', 'S06_elephant_trunk_up'], { l: 2, t: 50.5, w: 33, button: true, label: 'Tap the elephant', cls: 'tappable' }),
    frames(art, ['S06_elephant', 'S06_elephant_trunk_up'], { l: 65, t: 50.5, w: 33, button: true, label: 'Tap the other elephant', cls: 'tappable ele-mirror' }),
  ];
  eles.forEach((e, i) => {
    // the image sits in its own box, so the mirror (CSS, on the image) and the
    // idle sway (GSAP, on the box) never touch the same transform
    const inner = el('div', 'ele-inner', e);
    [...e.querySelectorAll('.frame')].forEach((k) => inner.appendChild(k));
    // a slow, heavy idle: weight shifts from foot to foot
    if (!reduced) gsap.to(inner, { rotation: 1.2, y: -1.5, transformOrigin: '50% 100%', duration: 2.4 + i * 0.5, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: i * 0.8 });
    let busy = false;
    e.addEventListener('click', () => {
      if (busy) return;
      busy = true;
      sound.play('elephant', { rate: 1 + i * 0.08 });
      e.show(1); // trunk up while it trumpets
      if (reduced) return setTimeout(() => (e.show(0), (busy = false)), 1200);
      const H = art.offsetHeight;
      // a small hop and a happy wiggle of the whole elephant (about 4 degrees each way)
      gsap.timeline({ onComplete: () => { e.show(0); busy = false; } })
        .to(e, { y: -H * 0.02, duration: 0.18, ease: 'power2.out' })
        .to(e, { y: 0, duration: 0.2, ease: 'power2.in' })
        .to(e, { y: H * 0.003, duration: 0.06, yoyo: true, repeat: 1, ease: 'power1.out' })
        .to(e, { keyframes: { rotation: [0, -4, 4, -4, 4, -2, 0] }, transformOrigin: '50% 100%', duration: 0.9, ease: 'sine.inOut' }, 0.1)
        .to({}, { duration: 0.3 });
      petalsFrom(e, { count: 14, size: 0.7, power: 0.6 });
    });
  });

  // the five diyas are part of the artwork; as the guest arrives each one's
  // flame starts to glow and flicker, left to right
  const glows = DIYAS.map((x) => {
    const g = el('div', 'flame-glow', art, { 'aria-hidden': 'true' });
    Object.assign(g.style, { left: x + '%', top: DIYA_Y + 1.5 + '%' });
    gsap.set(g, { xPercent: -50, yPercent: -50, opacity: 0, scale: 0.4 });
    return g;
  });
  const flicker = (g) => {
    gsap.to(g, { opacity: rand(0.7, 1), scale: rand(0.9, 1.1), duration: rand(0.12, 0.35), ease: 'sine.inOut', onComplete: () => flicker(g) });
  };
  let lit = 0;
  ScrollTrigger.create({
    trigger: art,
    start: 'top 60%',
    end: 'bottom bottom',
    onUpdate: (st) => {
      const n = Math.ceil(st.progress * DIYAS.length * 1.05);
      while (lit < Math.min(n, DIYAS.length)) {
        const g = glows[lit++];
        if (reduced) gsap.set(g, { opacity: 0.9, scale: 1 });
        else gsap.to(g, { opacity: 1, scale: 1, duration: 0.6, ease: 'power2.out', onComplete: () => flicker(g) });
      }
    },
  });

  // the final toran, where the parrot comes to rest
  const toran = el('img', 'toran toran-final', art.parentNode, { src: src('S00_toran'), alt: '', 'aria-hidden': 'true', loading: 'lazy' });
  const io = new IntersectionObserver(
    (e) => {
      if (!e[0].isIntersecting) return;
      io.disconnect();
      parrot.release && parrot.release();
      const p = parrot.pointOf(toran, 0.5, 0.42);
      parrot.flyTo(p.x, p.y, { look: true });
      if (!reduced) setTimeout(() => swing(toran, { amp: 1.2, freq: 1.1, damp: 1.6, origin: '50% 0%' }), 1700);
    },
    { threshold: 0.9 }
  );
  io.observe(toran);
}

const EMOJIS = ['🎉', '🥳', '💃', '🕺', '❤️', '💖', '😍', '✨', '🌸', '🌼', '💐', '🪔', '🎊', '🙌', '🎶', '💍', '🥰', '🌺'];
/** Covers the screen with tiny emojis, piled on top of each other, then clears them away. */
function emojiStorm() {
  const layer = document.createElement('div');
  layer.className = 'emoji-storm';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  const W = innerWidth, H = innerHeight;
  // enough to cover every bit of the screen at this size
  const n = Math.min(900, Math.round((W * H) / 520));
  const frag = document.createDocumentFragment();
  const items = [];
  for (let i = 0; i < n; i++) {
    const e = document.createElement('span');
    e.textContent = EMOJIS[(Math.random() * EMOJIS.length) | 0];
    e.style.left = Math.random() * W - 12 + 'px';
    e.style.top = Math.random() * H - 12 + 'px';
    e.style.fontSize = rand(16, 32) + 'px';
    frag.appendChild(e);
    items.push(e);
  }
  layer.appendChild(frag);
  if (reduced) {
    gsap.set(items, { opacity: 1 });
    return gsap.to(layer, { opacity: 0, delay: 1.6, duration: 0.5, onComplete: () => layer.remove() });
  }
  gsap.set(items, { scale: 0, rotation: () => rand(-40, 40) });
  gsap
    .timeline({ onComplete: () => layer.remove() })
    // they pop in all over the screen, fast, until it is full
    .to(items, { scale: 1, duration: 0.35, ease: 'back.out(3)', stagger: { each: 1.4 / n, from: 'random' } })
    .to({}, { duration: 0.9 })
    // then everything tumbles off the bottom
    .to(items, { y: () => H + rand(40, 200), rotation: () => rand(-200, 200), duration: () => rand(0.9, 1.5), ease: 'power2.in', stagger: { each: 0.5 / n, from: 'random' } });
}
