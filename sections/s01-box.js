// S01 Sealed box: the first screen. Page scroll stays locked until the box opens.
import { layer, frames, el } from '../src/core/assets.js';
import { gsap, reduced, wait, rand } from '../src/core/motion.js';
import { sound } from '../src/core/sound.js';
import { content } from '../src/core/guest.js';
import { petalsFrom, swing, fallInto } from '../src/core/nature.js';

const BOX = { cx: 50, cy: 54, w: 64 };
const BELLS = [
  ['top left', 22.5, 37],
  ['top right', 77.6, 37],
  ['bottom left', 22, 71],
  ['bottom right', 78, 71],
];

export const images = [
  'S01_box_base', 'S01_lid', 'S01_lid_tilted', 'S01_seal', 'S01_seal_cracked', 'S01_bell',
  'S01_marigold_top', 'S01_marigold_falling', 'S01_petal_sheet', 'S01_scroll_rolled', 'S00_parrot_sit', 'S00_parrot_look',
];

export function initS01({ art, parrot, onDone }) {
  const c = content.copy;
  const box = el('div', 'layer s01-box', art);
  Object.assign(box.style, { left: '0', top: '0', width: '100%', height: '100%' });

  layer(box, 'S01_box_base', { ...BOX, alt: 'An open gift box lined with cream silk' });
  const scroll = layer(box, 'S01_scroll_rolled', { cx: 50, cy: 52.7, w: 51, button: true, label: 'Open the invitation scroll', cls: 'tappable' });
  scroll.disabled = true;

  // 12 marigold spots on an oval around the scroll
  const ring = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const m = frames(box, ['S01_marigold_falling', 'S01_marigold_top'], {
      cx: 50 + Math.cos(a) * 21,
      cy: 54 + Math.sin(a) * 12.5,
      w: 9.5,
    });
    m.style.visibility = 'hidden';
    return m;
  });

  const lid = frames(box, ['S01_lid', 'S01_lid_tilted'], { ...BOX, alt: 'A closed indigo gift box with gold lotuses' });
  const seal = frames(box, ['S01_seal', 'S01_seal_cracked'], { l: 38, t: 46, w: 24, button: true, label: 'Tap the seal to open the box', cls: 'tappable seal' });

  const bells = BELLS.map(([name, cx, cy]) => {
    const b = layer(art, 'S01_bell', { cx, cy, w: 8.5, button: true, label: `Ring the ${name} bell`, cls: 'tappable bell' });
    b.addEventListener('click', () => {
      swing(b.firstChild, { amp: rand(20, 26), freq: 1.7, damp: 1.6, origin: '50% 6%' });
      sound.play('chime', { rate: [1, 1.12, 0.94, 1.06][BELLS.findIndex((x) => x[0] === name)] });
    });
    return b;
  });

  const hint = el('p', 'hint outlined', art, { text: c.box_hint });
  hint.style.top = '79%';
  const skip = el('button', 'skip', art.parentElement, { type: 'button', text: c.skip, 'aria-label': 'Skip the box opening' });

  requestAnimationFrame(() => parrot.perchOn(bells[1], 0.45, 0.12));

  // a soft "breathing" invite to tap, with a tiny settle wobble now and then
  const pulse = reduced ? null : gsap.to(box, { scale: 1.02, duration: 1.1, repeat: -1, yoyo: true, ease: 'sine.inOut', transformOrigin: '50% 54%' });
  const nudge = reduced
    ? null
    : gsap.timeline({ repeat: -1, repeatDelay: 3.5, delay: 2.5 }).to(seal, { keyframes: { rotation: [0, -6, 5, -3, 1.5, 0] }, duration: 0.9, ease: 'none' });

  let opened = false;
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    onDone(scroll);
  };

  async function open(fast) {
    if (opened) return;
    opened = true;
    pulse && pulse.kill();
    nudge && nudge.kill();
    gsap.to(box, { scale: 1, duration: 0.3, ease: 'power2.out' });
    gsap.to(seal, { rotation: 0, duration: 0.15 });
    gsap.to([hint, skip], { autoAlpha: 0, duration: 0.3 });
    seal.disabled = true;
    parrot.release();
    parrot.flyAway();

    if (fast || reduced) {
      gsap.to([seal, lid], { autoAlpha: 0, duration: fast ? 0.15 : 0.4 });
      ring.forEach((m) => {
        m.show(1);
        m.style.visibility = 'visible';
      });
      gsap.fromTo(ring, { autoAlpha: 0 }, { autoAlpha: 1, duration: fast ? 0.15 : 0.4 });
      await wait(fast ? 150 : 450);
      scroll.disabled = false;
      return finish();
    }

    // 1. seal cracks with a small press, the two halves tumble away under gravity
    sound.play('chime', { rate: 0.8, volume: 0.4 });
    await gsap.timeline().to(seal, { scale: 0.94, duration: 0.09, ease: 'power2.in' }).call(() => seal.show(1)).to(seal, { scale: 1, duration: 0.25, ease: 'back.out(3)' });
    await wait(120);
    const cracked = seal.children[1];
    const halves = [0, 1].map((side) => {
      const h = cracked.cloneNode();
      h.classList.remove('off');
      h.style.clipPath = side ? 'inset(0 0 0 50%)' : 'inset(0 50% 0 0)';
      seal.appendChild(h);
      return h;
    });
    cracked.classList.add('off');
    const W = art.offsetWidth;
    halves.forEach((h, side) => {
      const dir = side ? 1 : -1;
      const vx = dir * rand(0.22, 0.3) * W, vy = -rand(0.28, 0.36) * W, g = 2.2 * W, spin = dir * rand(120, 200);
      const p = { t: 0 };
      gsap.to(p, {
        t: 1.1,
        duration: 1.1,
        ease: 'none',
        onUpdate: () => gsap.set(h, { x: vx * p.t, y: vy * p.t + 0.5 * g * p.t * p.t, rotation: spin * p.t, opacity: 1 - Math.max(0, (p.t - 0.6) / 0.5) }),
      });
    });
    await wait(300);

    // 2. lid: a little lift on its hinge, then it rises and slides off the top
    lid.fade(1, 0.25);
    const off = art.getBoundingClientRect().top + art.offsetHeight * 0.54 + art.offsetHeight * 0.45;
    await gsap
      .timeline()
      .to(lid, { y: -art.offsetHeight * 0.035, rotation: -3, duration: 0.35, ease: 'power2.out' })
      .to(lid, { y: -off, x: W * 0.06, rotation: -12, duration: 0.9, ease: 'power2.inOut' });
    lid.style.visibility = 'hidden';

    // 3. twelve marigolds flutter down one by one and settle into a ring
    const from = art.getBoundingClientRect().top + art.offsetHeight * 0.62;
    ring.forEach((m, i) =>
      fallInto(m, {
        from: from + rand(-20, 40),
        duration: rand(1.15, 1.45),
        swayX: W * rand(0.025, 0.05),
        delay: i * 0.09,
        onLand: () => m.fade(1, 0.18),
      })
    );
    await wait(11 * 90 + 1350);

    // 4. a shower of petals
    petalsFrom(scroll, { count: 34, power: 1.1 });
    sound.play('petal');
    scroll.disabled = false;
    gsap.fromTo(scroll, { y: 0 }, { y: -6, duration: 0.6, yoyo: true, repeat: 1, ease: 'sine.inOut' });
    await wait(1300);
    finish();
  }

  seal.addEventListener('click', () => open(false));
  scroll.addEventListener('click', finish);
  skip.addEventListener('click', () => {
    skip.disabled = true;
    open(true);
  });
  return { open };
}
