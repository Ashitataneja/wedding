// S02 Scroll invite: untie the ribbon, pull the tassel down to unroll the paper.
import { layer, frames, el } from '../src/core/assets.js';
import { gsap, Draggable, reduced, wait, rand } from '../src/core/motion.js';
import { sound } from '../src/core/sound.js';
import { lightDiya, swing } from '../src/core/nature.js';
import { content, guestEvents, formatDate } from '../src/core/guest.js';

const TOP_ROD_Y = 17; // centre of the fixed top rod, % of artwork height
const CLOSED_Y = 21; // bottom rod centre when rolled up
const OPEN_Y = 79; // bottom rod centre when fully open
const PAPER = { l: 18, t: 17.5, w: 64 };
const PAPER_H = (64 * (1200 / 608)) / 1.5; // natural paper height in % of artwork
const SNAP = 0.6;

export const images = [
  'S02_bg', 'S02_rod', 'S02_paper', 'S02_paper_roll', 'S02_ribbon_tied', 'S02_ribbon_loose', 'S02_tassel',
  'S02_lotus_bud', 'S02_lotus_half', 'S02_lotus_open', 'S02_diya_off', 'S02_diya_on', 'S02_diya_flicker',
];

export function initS02({ art, parrot, onOpen }) {
  const c = content.copy;

  const stage = el('div', 'layer s02-scroll', art);
  Object.assign(stage.style, { left: 0, top: 0, width: '100%', height: '100%' });

  // paper (revealed with clip-path) and the invite text on it
  const paper = layer(stage, 'S02_paper', { ...PAPER, alt: '' });
  const text = el('div', 'invite', stage, { 'aria-live': 'polite' });
  const lines = [];
  const line = (t, cls = '') => t && lines.push(el('p', 'line ' + cls, text, { text: t }));
  line(c.invite_top, 'small caps');
  line(c.invite_blessing, 'small');
  line(`${content.couple.bride} & ${content.couple.groom}`, 'names');
  line(c.invite_line, 'small');
  const evs = guestEvents();
  if (evs.length) {
    line(c.invite_events_title, 'small caps gap');
    evs.forEach((e) => line(`${e.name} · ${formatDate(e)}`, 'event'));
  }
  line(content.couple.hashtag, 'tag');

  const topRod = layer(stage, 'S02_rod', { cx: 50, cy: TOP_ROD_Y, w: 84, alt: '' });

  // bottom rod + tassel move together
  const bottom = el('div', 'layer s02-bottom', stage);
  Object.assign(bottom.style, { left: 0, top: 0, width: '100%', height: '100%', pointerEvents: 'none' });
  const rod = layer(bottom, 'S02_rod', { cx: 50, cy: CLOSED_Y, w: 84, alt: '' });
  // the paper still wound round the bottom rod: it gets thinner as it unrolls,
  // and faint turns on its surface move round as the rod spins
  const roll = layer(bottom, 'S02_paper_roll', { cx: 50, cy: CLOSED_Y, w: PAPER.w + 4, alt: '' });
  const turns = el('div', 'roll-turns', roll, { 'aria-hidden': 'true' });
  const tassel = layer(bottom, 'S02_tassel', { cx: 50, t: CLOSED_Y + 2.4, w: 9, button: true, label: 'Pull the tassel down to open the scroll', cls: 'tappable tassel' });
  tassel.style.pointerEvents = 'auto';
  tassel.setAttribute('data-allow-touch', '');
  tassel.disabled = true;

  const ribbon = frames(stage, ['S02_ribbon_tied', 'S02_ribbon_loose'], { cx: 50, cy: CLOSED_Y - 1, w: 26, button: true, label: 'Untie the ribbon', cls: 'tappable ribbon' });

  const lotus = [
    [21.5, 21.5], [78.5, 21.5], [21.5, 75], [78.5, 75],
  ].map(([cx, cy]) => {
    const f = frames(stage, ['S02_lotus_bud', 'S02_lotus_half', 'S02_lotus_open'], { cx, cy, w: 9 });
    f.style.visibility = 'hidden';
    return f;
  });
  const diyas = [15, 85].map((cx) => frames(art, ['S02_diya_off', 'S02_diya_on', 'S02_diya_flicker'], { cx, cy: 88, w: 17, alt: 'A small brass diya' }));

  const hint = el('p', 'hint pill', art, { text: c.scroll_hint_ribbon });
  hint.style.top = '4%';
  hint.style.visibility = 'hidden';
  const skip = el('button', 'skip', art.parentElement, { type: 'button', text: c.skip, 'aria-label': 'Skip opening the scroll' });
  skip.style.visibility = 'hidden';

  // --- unrolling -----------------------------------------------------------
  let progress = 0;
  let done = false;
  const range = () => (art.offsetHeight * (OPEN_Y - CLOSED_Y)) / 100;
  const setRod = gsap.quickSetter(bottom, 'y', 'px');
  const lineMarks = () => lines.map((l) => ((l.offsetTop + text.offsetTop + l.offsetHeight) / art.offsetHeight) * 100);
  let marks = [];

  function setProgress(p) {
    progress = gsap.utils.clamp(0, 1, p);
    const rodY = CLOSED_Y + progress * (OPEN_Y - CLOSED_Y);
    setRod(progress * range());
    const shown = Math.max(0, rodY - 1.5 - PAPER.t);
    paper.firstChild.style.clipPath = `inset(0 0 ${Math.max(0, 100 - (shown / PAPER_H) * 100)}% 0)`;
    gsap.set(roll, { scaleY: 1 - 0.65 * progress });
    turns.style.backgroundPositionY = progress * range() * 0.9 + 'px';
    lines.forEach((l, i) => l.classList.toggle('shown', rodY - 2 > marks[i]));
  }

  const proxy = el('div', 'proxy', art);
  let drag;
  function enableDrag() {
    marks = lineMarks();
    tassel.disabled = false;
    drag = Draggable.create(proxy, {
      type: 'y',
      trigger: tassel,
      bounds: { minY: 0, maxY: range() },
      onPress() {
        gsap.killTweensOf(proxy);
        gsap.set(proxy, { y: progress * range() });
        this.update();
        hint.style.visibility = 'hidden';
      },
      onDrag() {
        setProgress(this.y / range());
      },
      onRelease() {
        if (progress >= SNAP) finish();
        else gsap.to(proxy, { y: 0, duration: reduced ? 0.1 : 0.75, ease: 'back.out(1.7)', onUpdate: () => setProgress(gsap.getProperty(proxy, 'y') / range()) });
      },
    })[0];
    // keyboard: Enter/Space on the tassel opens fully
    tassel.addEventListener('click', () => {
      if (!drag.isDragging && progress < 0.02) {
        gsap.to(proxy, { y: range() * 0.25, duration: 0.25, yoyo: true, repeat: 1, onUpdate: () => setProgress(gsap.getProperty(proxy, 'y') / range()) });
      }
    });
    tassel.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        finish();
      }
    });
  }

  function finish() {
    if (done) return;
    done = true;
    drag && drag.disable();
    tassel.disabled = true;
    skip.style.visibility = 'hidden';
    hint.style.visibility = 'hidden';
    const p = { v: progress };
    gsap.to(p, {
      v: 1,
      duration: reduced ? 0.2 : 1.1 * (1 - progress) + 0.35,
      ease: 'power1.inOut',
      onUpdate: () => setProgress(p.v),
      onComplete: celebrate,
    });
  }

  async function celebrate() {
    lines.forEach((l) => l.classList.add('shown'));
    // lotus corners: bud -> half -> open
    lotus.forEach((f, i) => {
      f.style.visibility = 'visible';
      if (reduced) return f.show(2);
      gsap
        .timeline({ delay: i * 0.15 })
        .fromTo(f, { scale: 0.2, autoAlpha: 0, transformOrigin: '50% 90%' }, { scale: 1, autoAlpha: 1, duration: 0.6, ease: 'power3.out' })
        .call(() => f.fade(1, 0.35), null, '-=0.1')
        .call(() => f.fade(2, 0.45), null, '+=0.35');
    });
    await wait(500);
    // diyas light up, then flicker forever
    diyas.forEach((d, i) => {
      setTimeout(() => lightDiya(d), i * 350);
    });
    sound.play('chime');
    await wait(700);
    onOpen();
  }

  // --- ribbon --------------------------------------------------------------
  ribbon.addEventListener('click', () => {
    ribbon.disabled = true;
    const H = art.offsetHeight, W = art.offsetWidth;
    const [tied, loose] = ribbon.children;
    let fall;
    if (reduced) {
      fall = gsap.to(ribbon, { autoAlpha: 0, duration: 0.3 });
    } else {
      // a tug on the tail, the bow's loops collapse into the knot...
      fall = gsap
        .timeline()
        .to(tied, { scaleX: 1.06, scaleY: 0.94, duration: 0.1, ease: 'power2.out', transformOrigin: '50% 45%' })
        .to(tied, { scaleX: 0.45, scaleY: 0.8, duration: 0.22, ease: 'power2.in' })
        // ...and the loose ribbon is left hanging from its bead, swinging
        .call(() => ribbon.fade(1, 0.12))
        .add(() => swing(loose, { amp: 14, freq: 1.3, damp: 2.4, origin: '7% 5.5%' })) // pivots on its bead, where the bow was
        .to({}, { duration: 0.75 })
        // then it slips off the rod and falls lengthwise, fluttering, slowed by the air
        .add(() => {
          const p = { t: 0 };
          gsap.to(p, {
            t: 1.3,
            duration: 1.3,
            ease: 'none',
            onUpdate: () => {
              const t = p.t;
              gsap.set(ribbon, {
                y: H * 0.95 * Math.pow(t / 1.3, 1.6),
                x: W * 0.035 * Math.sin(t * 3.6),
                rotation: -6 * Math.min(1, t * 1.5) + 4 * Math.sin(t * 2.4),
                skewX: 9 * Math.sin(t * 12) * Math.min(1, t * 2),
                opacity: 1 - Math.max(0, (t - 0.9) / 0.4),
              });
            },
          });
        })
        .to({}, { duration: 1.3 });
    }
    fall.then(() => (ribbon.style.display = 'none'));
    hint.textContent = c.scroll_hint_drag;
    hint.style.top = '40%';
    hint.style.visibility = 'visible';
    enableDrag();
    if (!reduced) gsap.fromTo(tassel.firstChild, { y: 0 }, { y: 8, duration: 0.45, repeat: 5, yoyo: true, ease: 'sine.inOut', delay: 0.8 });
  });

  skip.addEventListener('click', () => {
    if (!ribbon.disabled) {
      ribbon.disabled = true;
      ribbon.style.display = 'none';
      enableDrag();
    }
    finish();
  });

  window.addEventListener('resize', () => {
    if (drag) drag.applyBounds({ minY: 0, maxY: range() });
    marks = lineMarks();
    setProgress(progress);
  });
  setProgress(0);

  /** Called by S01: the rolled scroll zooms up from the box into this one. */
  function enter() {
    hint.style.visibility = 'visible';
    skip.style.visibility = 'visible';
    if (reduced) return gsap.fromTo(stage, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 });
    // the scroll is already in place (the box zoomed into it); the hints fade in
    gsap.set(stage, { autoAlpha: 1 });
    return gsap.fromTo([hint, skip], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, delay: 0.2 });
  }
  const xy = (p) => [p.x, p.y];

  return { enter, finish, diyas };
}
