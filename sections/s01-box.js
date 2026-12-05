// S01 Sealed box: the first screen. Page scroll stays locked until the box opens.
import { layer, frames, el } from '../src/core/assets.js';
import { gsap, reduced, wait, rand } from '../src/core/motion.js';
import { sound } from '../src/core/sound.js';
import { content } from '../src/core/guest.js';

const BOX = { cx: 50, cy: 54, w: 64 };
const BELLS = [
  ['top left', 22.5, 37],
  ['top right', 77.6, 37],
  ['bottom left', 22, 71],
  ['bottom right', 78, 71],
];

export const images = [
  'S01_bg', 'S01_box_base', 'S01_lid', 'S01_lid_tilted', 'S01_seal', 'S01_seal_cracked', 'S01_bell',
  'S01_marigold_top', 'S01_marigold_falling', 'S01_petals', 'S01_scroll_rolled', 'S00_parrot_sit', 'S00_parrot_look',
];

export function initS01({ art, parrot, onDone }) {
  const c = content.copy;
  const box = el('div', 'layer s01-box', art);
  Object.assign(box.style, { left: '0', top: '0', width: '100%', height: '100%' });

  layer(box, 'S01_box_base', { ...BOX, alt: 'An open gift box lined with cream silk' });
  const scroll = layer(box, 'S01_scroll_rolled', { cx: 50, cy: 52.7, w: 51, button: true, label: 'Open the invitation scroll', cls: 'tappable' });
  scroll.disabled = true;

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
  const sealBox = { l: 38, t: 46, w: 24 };
  const seal = frames(box, ['S01_seal', 'S01_seal_cracked'], { ...sealBox, button: true, label: 'Tap the seal to open the box', cls: 'tappable seal' });

  const bells = BELLS.map(([name, cx, cy]) => {
    const b = layer(art, 'S01_bell', { cx, cy, w: 8.5, button: true, label: `Ring the ${name} bell`, cls: 'tappable bell' });
    b.addEventListener('click', () => {
      gsap.killTweensOf(b.firstChild);
      gsap.fromTo(
        b.firstChild,
        { rotation: 0 },
        { keyframes: { rotation: [0, 20, -15, 9, -4, 0] }, duration: reduced ? 0.2 : 1.1, transformOrigin: '50% 6%', ease: 'none' }
      );
      sound.play('chime');
    });
    return b;
  });

  const hint = el('p', 'hint outlined', art, { text: c.box_hint });
  hint.style.top = '79%';
  const skip = el('button', 'skip', art.parentElement, { type: 'button', text: c.skip, 'aria-label': 'Skip the box opening' });

  // The parrot waits on the top-right bell.
  requestAnimationFrame(() => parrot.perchOn(bells[1], 0.45, 0.12));

  const pulse = reduced ? null : gsap.to(box, { scale: 1.02, duration: 0.9, repeat: -1, yoyo: true, ease: 'sine.inOut', transformOrigin: '50% 54%' });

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
    gsap.to(box, { scale: 1, duration: 0.2 });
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

    // 1. seal cracks, halves slide apart
    seal.show(1);
    gsap.fromTo(seal, { scale: 1.08 }, { scale: 1, duration: 0.2, ease: 'power2.out' });
    await wait(260);
    const crackedImg = seal.children[1];
    const halves = [0, 1].map((side) => {
      const h = crackedImg.cloneNode();
      h.classList.remove('off');
      h.style.clipPath = side ? 'inset(0 0 0 50%)' : 'inset(0 50% 0 0)';
      seal.appendChild(h);
      return h;
    });
    crackedImg.classList.add('off');
    gsap.to(halves[0], { xPercent: -40, rotation: -18, autoAlpha: 0, duration: 0.6, ease: 'power2.in' });
    gsap.to(halves[1], { xPercent: 40, rotation: 18, autoAlpha: 0, duration: 0.6, ease: 'power2.in' });
    await wait(380);

    // 2. lid tilts, rises and slides off the top of the screen
    lid.show(1);
    const off = art.getBoundingClientRect().top + art.offsetHeight * 0.54 + 50;
    await gsap
      .timeline()
      .to(lid, { y: -art.offsetHeight * 0.06, rotation: -6, duration: 0.25, ease: 'power2.out' })
      .to(lid, { y: -off - art.offsetHeight * 0.4, rotation: -14, duration: 0.9, ease: 'power2.inOut' });
    lid.style.visibility = 'hidden';

    // 3. twelve marigolds drop in one by one and land in a ring
    const drop = art.offsetHeight * 0.6;
    ring.forEach((m, i) => {
      gsap
        .timeline({ delay: i * 0.09 })
        .set(m, { visibility: 'visible', y: -drop, rotation: rand(-160, 160) })
        .to(m, { y: 0, rotation: 0, duration: 0.55, ease: 'power2.in' })
        .call(() => m.show(1))
        .fromTo(m, { scaleY: 0.82, scaleX: 1.12 }, { scaleY: 1, scaleX: 1, duration: 0.35, ease: 'back.out(3)' });
    });
    await wait(11 * 90 + 900);

    // 4. a burst of petals
    burst(art, 50, 52);
    sound.play('petal');
    scroll.disabled = false;
    gsap.fromTo(scroll, { scale: 1 }, { scale: 1.05, duration: 0.5, yoyo: true, repeat: 1, ease: 'sine.inOut' });
    await wait(1100);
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

/** Petal shower from (cx, cy) in % of the artwork box. Re-used by other sections. */
export function burst(art, cx, cy, n = 6) {
  if (reduced) return;
  for (let i = 0; i < n; i++) {
    const p = layer(art, 'S01_petals', { cx, cy, w: 40 });
    p.style.zIndex = 30;
    p.style.pointerEvents = 'none';
    const a = (i / n) * Math.PI * 2 + rand(-0.4, 0.4);
    gsap
      .timeline({ onComplete: () => p.remove() })
      .fromTo(
        p,
        { scale: 0.2, rotation: rand(-90, 90), autoAlpha: 1 },
        { scale: rand(1, 1.5), x: Math.cos(a) * art.offsetWidth * 0.32, y: Math.sin(a) * art.offsetWidth * 0.32 + 30, rotation: '+=' + rand(-120, 120), duration: 1.5, ease: 'power2.out' }
      )
      .to(p, { autoAlpha: 0, duration: 0.6 }, '-=0.6');
  }
}
