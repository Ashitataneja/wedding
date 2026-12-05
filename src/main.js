import './style.css';
import { el, preload, src, has } from './core/assets.js';
import { gsap, reduced, wait } from './core/motion.js';
import { lockScroll, unlockScroll } from './core/lock.js';
import { mountSoundToggle } from './core/sound.js';
import { createParrot } from './core/parrot.js';
import { initS01, images as s01Images } from '../sections/s01-box.js';
import { initS02, images as s02Images } from '../sections/s02-scroll.js';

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
export function makeSection(id, { stage = false, bg = null, label = '' } = {}) {
  const section = el('section', `sec ${id}` + (stage ? ' stage' : ''), column, { id, 'aria-label': label });
  // Stage sections fill the screen: the background pattern covers the whole
  // screen, the moving parts stay in the uncropped 2:3 box in the middle.
  if (stage && bg) section.style.backgroundImage = `url(${src(bg)})`;
  if (column.querySelectorAll('.sec').length > 1) {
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
    // the rolled scroll zooms up out of the box while the page moves to S02
    if (!reduced) gsap.to(rolled, { scale: 2.6, y: -innerHeight * 0.15, autoAlpha: 0, duration: 0.8, ease: 'power2.in' });
    await wait(reduced ? 0 : 350);
    gsap.to(window, { scrollTo: { y: s2.section.offsetTop, autoKill: false }, duration: reduced ? 0 : 1, ease: 'power2.inOut' });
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

function buildRest() {
  // Steps 2-5 add S03, S04, E1-E4, S05 and S06 here.
  const stub = makeSection('stub', { label: 'Coming next' });
  stub.section.remove();
  rest.appendChild(stub.section);
  el('p', 'stub-note', stub.art, { text: 'S03 onwards: next build step' });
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
