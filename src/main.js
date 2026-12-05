import './style.css';
import { el, preload, src, has, setLazyDefault, loadImages } from './core/assets.js';
import { gsap, ScrollTrigger, reduced, wait } from './core/motion.js';
import { content, guestEvents } from './core/guest.js';
import { detailsCard } from './core/card.js';
import { lockScroll, unlockScroll } from './core/lock.js';
import { mountSoundToggle } from './core/sound.js';
import { createParrot } from './core/parrot.js';
import { initS01, images as s01Images } from '../sections/s01-box.js';
import { initS02, images as s02Images } from '../sections/s02-scroll.js';
import { initS03 } from '../sections/s03-jharokha.js';
import { initS04 } from '../sections/s04-story.js';
import { initE1 } from '../sections/e1-haldi.js';
import { initE2 } from '../sections/e2-mehendi.js';
import { initE3 } from '../sections/e3-sangeet.js';
import { initE4 } from '../sections/e4-wedding.js';
import { initS05 } from '../sections/s05-countdown.js';
import { initS06 } from '../sections/s06-blessings.js';

// show focus outlines only to keyboard users, never after a tap
addEventListener('keydown', (e) => e.key === 'Tab' && document.documentElement.classList.add('kbd'));
addEventListener('pointerdown', () => document.documentElement.classList.remove('kbd'));

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

const app = document.getElementById('app');
const column = el('main', 'column', app);
const sizeVar = () => column.style.setProperty('--cw', column.offsetWidth + 'px');
new ResizeObserver(sizeVar).observe(column);
sizeVar();

// S00: repeating side borders above the section backgrounds
['left', 'right'].forEach((side) => {
  const b = el('div', `border border-${side}`, column, { 'aria-hidden': 'true' });
  if (has('S00_border')) b.style.backgroundImage = `url(${src('S00_border')})`;
});
if (has('S00_side_tile')) document.body.style.setProperty('--side-tile', `url(${src('S00_side_tile')})`);

/** A section: a 2:3 artwork box. Stage sections also fill the screen height. */
export function makeSection(id, { stage = false, bg = null, label = '', parent = column, cls = '' } = {}) {
  const section = el('section', `sec ${id} ${cls}` + (stage ? ' stage' : ''), parent, { id, 'aria-label': label });
  // Stage sections fill the screen: the background pattern covers the whole
  // screen, the moving parts stay in the uncropped 2:3 box in the middle.
  if (stage && bg) section.style.backgroundImage = `url(${src(bg)})`;
  if (column.querySelectorAll('.sec').length > 1 && has('S00_toran')) {
    // S00_toran across every seam, half over each section
    el('img', 'toran', section, { src: src('S00_toran'), alt: '', 'aria-hidden': 'true' });
  }
  const art = el('div', 'art', section);
  return { section, art };
}

const parrot = createParrot(column);
mountSoundToggle(app);
lockScroll();

const s1 = makeSection('s01', { stage: true, bg: 'S01_bg', label: 'A sealed gift box' });
const s2 = makeSection('s02', { stage: true, bg: 'S02_bg', label: 'The invitation scroll' });
const rest = el('div', 'rest', column);
rest.hidden = true;

preload([...s01Images, ...s02Images]);

let s02;
initS01({
  art: s1.art,
  parrot,
  async onDone(rolled) {
    const sec2 = s2.section;
    if (reduced) {
      window.scrollTo(0, sec2.offsetTop);
      return s02.enter();
    }
    // One camera move, no page scrolling: zoom into the box around the rolled
    // scroll while it stands up, crossfade in place to the S02 closed scroll
    // (same size, same spot), let S01 fade out behind it, then jump the page.
    const stage = s2.art.querySelector('.s02-scroll');
    const rods = [...stage.querySelectorAll('[data-layer="S02_rod"]')].map((r) => r.getBoundingClientRect());
    const top2 = sec2.getBoundingClientRect().top;
    const T = { l: rods[0].left, r: rods[0].right, t: Math.min(rods[0].top, rods[1].top) - top2, b: Math.max(rods[0].bottom, rods[1].bottom) - top2 };
    const R = rolled.getBoundingClientRect();
    const S = s1.section.getBoundingClientRect();
    const k = (T.r - T.l) / R.width;
    const rc = { x: R.left + R.width / 2 - S.left, y: R.top + R.height / 2 - S.top };
    const tc = { x: (T.l + T.r) / 2 - S.left, y: (T.t + T.b) / 2 - S.top };
    const stand = (T.b - T.t) / (R.height * k); // how much taller it is standing up

    // S02 laid over S01 at the spot it will occupy after the jump, empty for now
    const bgFade = el('div', 'bg-fade', sec2, { 'aria-hidden': 'true' });
    sec2.prepend(bgFade);
    Object.assign(bgFade.style, { position: 'absolute', inset: 0, background: getComputedStyle(sec2).background });
    const bgImage = sec2.style.backgroundImage;
    sec2.style.background = 'transparent';
    const others = [...s2.art.children, sec2.querySelector('.toran'), sec2.querySelector('.skip')].filter((n) => n && n !== stage);
    sec2.style.willChange = 'transform';
    gsap.set(sec2, { y: -top2, zIndex: 40 });
    gsap.set([bgFade, ...others], { autoAlpha: 0 });
    gsap.set(stage, { autoAlpha: 0 });

    await gsap
      .timeline()
      .to(s1.section, { x: tc.x - k * rc.x, y: tc.y - k * rc.y, scale: k, transformOrigin: '0 0', duration: 1.3, ease: 'power2.inOut' }, 0)
      .to(rolled, { scaleY: stand, duration: 1.3, ease: 'power2.inOut' }, 0)
      .fromTo(rolled, { rotationX: 0 }, { rotationX: -28, transformPerspective: 500, duration: 0.65, ease: 'sine.out', yoyo: true, repeat: 1 }, 0)
      // crossfade in place to the closed scroll
      .to(stage, { autoAlpha: 1, duration: 0.35, ease: 'none' }, '>-0.05')
      .to(rolled, { autoAlpha: 0, duration: 0.35, ease: 'none' }, '<0.1')
      // the S02 artwork comes up behind it and S01 fades out
      .to([bgFade, ...others.filter((n) => !n.classList.contains('hint') && !n.classList.contains('skip'))], { autoAlpha: 1, duration: 0.6, ease: 'sine.inOut' })
      .to(s1.section, { autoAlpha: 0, duration: 0.6, ease: 'sine.inOut' }, '<');

    // the jump: S02 back in the flow and the page moved to it in the same frame.
    // S02 keeps its own compositor layer, so nothing has to repaint at the jump.
    gsap.set(sec2, { y: 0 });
    window.scrollTo(0, sec2.offsetTop);
    gsap.set(s1.section, { clearProps: 'transform,opacity,visibility' });
    others.forEach((n) => gsap.set(n, { clearProps: 'opacity,visibility' }));
    requestAnimationFrame(() => requestAnimationFrame(() => {
      sec2.style.background = '';
      sec2.style.backgroundImage = bgImage;
      gsap.set(sec2, { zIndex: '' });
      setTimeout(() => bgFade.remove(), 400);
    }));
    s02.enter();
  },
});

s02 = initS02({
  art: s2.art,
  parrot,
  onOpen() {
    unlockScroll();
    rest.hidden = false;
    buildRest();
    showScrollCue();
  },
});

const BUILDERS = { haldi: initE1, mehendi: initE2, sangeet: initE3, wedding: initE4 };
const THEMES = { haldi: 'haldi', mehendi: 'mehendi', sangeet: 'sangeet', wedding: 'wedding' };

function buildRest() {
  setLazyDefault(true); // everything from here loads just before it scrolls in
  const navItems = [];

  const s3 = makeSection('s03', { parent: rest, label: `${content.couple.bride} and ${content.couple.groom}` });
  initS03({ art: s3.art, parrot });
  const s4 = makeSection('s04', { parent: rest, label: 'Our story' });
  initS04({ art: s4.art, parrot });
  navItems.push(['Our story', s4.section]);

  guestEvents().forEach((ev) => {
    const build = BUILDERS[ev.id];
    if (!build) return;
    const { section, art } = makeSection(`e-${ev.id}`, { parent: rest, label: ev.name, cls: 'event' });
    // E sections begin and end on cream
    section.insertBefore(el('div', 'band band-top'), art);
    const arts = [art];
    if (ev.id === 'wedding') {
      arts.push(el('div', 'art', section), el('div', 'art art-pheras', section));
    }
    // the ticket sits in its own cream band under the event's scene, so it never
    // covers anything you can tap
    const band = el('div', 'band band-ticket', section);
    const card = detailsCard(band, ev, { theme: THEMES[ev.id] });
    build({ art, arts, parrot, card, ev });
    navItems.push([ev.name, section]);
  });

  const s5 = makeSection('s05', { parent: rest, label: 'Countdown' });
  initS05({ art: s5.art, parrot });
  navItems.push(['Countdown', s5.section]);
  const s6 = makeSection('s06', { parent: rest, label: 'With blessings' });
  initS06({ art: s6.art, parrot });
  navItems.push(['Blessings', s6.section]);

  preloadAhead();
  mountNav(navItems);
  requestAnimationFrame(() => ScrollTrigger.refresh());
}

/** Load each section's images when it is about one screen away. */
function preloadAhead() {
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        loadImages(e.target);
      }),
    { rootMargin: '0px 0px 200% 0px' }
  );
  rest.querySelectorAll('.sec').forEach((s) => io.observe(s));
}

/** Floating marigold: a small menu of the guest's sections. */
function mountNav(items) {
  const wrap = el('nav', 'nav', app, { 'aria-label': 'Sections' });
  const btn = el('button', 'nav-btn', wrap, { type: 'button', 'aria-label': 'Open the menu', 'aria-expanded': 'false', 'aria-controls': 'nav-list' });
  if (has('S01_marigold_top')) el('img', '', btn, { src: src('S01_marigold_top'), alt: '' });
  const list = el('ul', 'nav-list', wrap, { id: 'nav-list' });
  items.forEach(([label, target]) => {
    const li = el('li', '', list);
    const a = el('button', '', li, { type: 'button', text: label });
    a.addEventListener('click', () => {
      toggle(false);
      gsap.to(window, { scrollTo: { y: target, offsetY: 0 }, duration: reduced ? 0 : 1.2, ease: 'power3.inOut' });
    });
  });
  let open = false;
  const toggle = (v = !open) => {
    open = v;
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close the menu' : 'Open the menu');
    wrap.classList.toggle('open', open);
    gsap.to(btn.firstChild, { rotation: open ? 180 : 0, duration: 0.6, ease: 'back.out(1.6)' });
    if (open) gsap.fromTo(list.children, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, stagger: 0.04, duration: 0.3, ease: 'power2.out' });
  };
  btn.addEventListener('click', () => toggle());
  document.addEventListener('keydown', (e) => e.key === 'Escape' && open && toggle(false));
  gsap.fromTo(wrap, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'back.out(2)', delay: 0.8 });
}

function showScrollCue() {
  const cue = el('div', 'scroll-cue outlined', app, { text: 'Scroll down', role: 'status' });
  el('span', 'chev', cue, { 'aria-hidden': 'true', text: '⌄' });
  gsap.fromTo(cue, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5 });
  const hide = () => {
    if (window.scrollY > s2.section.offsetTop + 40) {
      gsap.to(cue, { autoAlpha: 0, duration: 0.3, onComplete: () => cue.remove() });
      window.removeEventListener('scroll', hide);
    }
  };
  window.addEventListener('scroll', hide, { passive: true });
}
