// S01 Sealed box: the first screen. Page scroll stays locked until the box opens.
import { layer, frames, el } from '../src/core/assets.js';
import { gsap, reduced, wait, rand } from '../src/core/motion.js';
import { sound } from '../src/core/sound.js';
import { content } from '../src/core/guest.js';
import { petalsFrom, swing } from '../src/core/nature.js';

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

/** A few flecks of wax that snap off when the seal cracks. */
function crumbs(seal, art) {
  const r = seal.getBoundingClientRect(), a = art.getBoundingClientRect();
  const W = a.width;
  for (let i = 0; i < 7; i++) {
    const d = el('span', 'wax-crumb', art, { 'aria-hidden': 'true' });
    const x0 = r.left - a.left + r.width * rand(0.42, 0.58), y0 = r.top - a.top + r.height * rand(0.3, 0.6);
    const vx = rand(-0.25, 0.25) * W, vy = -rand(0.15, 0.35) * W, g = 2.6 * W, spin = rand(-400, 400);
    const p = { t: 0 };
    gsap.to(p, {
      t: 0.8,
      duration: 0.8,
      ease: 'none',
      onUpdate: () => gsap.set(d, { x: x0 + vx * p.t, y: y0 + vy * p.t + 0.5 * g * p.t * p.t, rotation: spin * p.t, opacity: 1 - p.t / 0.8 }),
      onComplete: () => d.remove(),
    });
  }
}

/** One marigold falling from (random x, startY on screen) into its place. */
function dropFlower(m, art, startY, delay) {
  const r = m.getBoundingClientRect(), a = art.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const fromX = a.left + a.width * rand(0.22, 0.78) - cx;
  const fromY = startY - cy;
  const endRot = rand(-15, 15);
  gsap.set(m, { x: fromX, y: fromY, rotation: endRot + rand(-180, 180), autoAlpha: 0 });
  gsap
    .timeline({ delay })
    .set(m, { autoAlpha: 1 }, 0)
    // gravity: speeding up all the way down; the sideways drift eases off
    .to(m, { y: 0, duration: 0.55, ease: 'power2.in' }, 0)
    .to(m, { x: 0, duration: 0.55, ease: 'power1.out' }, 0)
    .to(m, { rotation: endRot, duration: 0.55, ease: 'power1.out' }, 0)
    .call(() => m.fade(1, 0.12))
    // a small bounce, a squash, and it settles
    .to(m, { y: -r.height * 0.22, scaleY: 0.92, scaleX: 1.06, duration: 0.12, ease: 'power2.out' })
    .to(m, { y: 0, scaleY: 1, scaleX: 1, duration: 0.18, ease: 'power2.in' });
}

export function initS01({ art, parrot, onDone }) {
  const c = content.copy;
  const box = el('div', 'layer s01-box', art);
  Object.assign(box.style, { left: '0', top: '0', width: '100%', height: '100%' });

  layer(box, 'S01_box_base', { ...BOX, alt: 'An open gift box lined with cream silk' });
  const scroll = layer(box, 'S01_scroll_rolled', { cx: 50, cy: 52.7, w: 51, button: true, label: 'Open the invitation scroll', cls: 'tappable' });
  scroll.disabled = true;

  // 12 marigold spots on an oval around the scroll
  const flowers = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const m = frames(box, ['S01_marigold_falling', 'S01_marigold_top'], {
      cx: 50 + Math.cos(a) * 21,
      cy: 54 + Math.sin(a) * 12.5,
      w: 9.5,
    });
    m.style.visibility = 'hidden';
    return m;
  });

  // soft shadow under the lid: it spreads and fades as the lid is lifted
  const shadow = el('div', 'lid-shadow', box, { 'aria-hidden': 'true' });
  const lid = frames(box, ['S01_lid', 'S01_lid_tilted'], { ...BOX, alt: 'A closed indigo gift box with gold lotuses' });
  Object.assign(shadow.style, { left: lid.box.l + 3 + '%', top: lid.box.t + 3 + '%', width: lid.box.w - 6 + '%', height: lid.box.h - 6 + '%' });
  gsap.set(shadow, { opacity: 0 });
  const seal = frames(box, ['S01_seal', 'S01_seal_cracked'], { l: 38, t: 46, w: 24, button: true, label: 'Tap the seal to open the box', cls: 'tappable seal' });
  const ring = el('span', 'tap-ring', seal, { 'aria-hidden': 'true' });

  const bells = BELLS.map(([name, cx, cy]) => {
    const b = layer(art, 'S01_bell', { cx, cy, w: 8.5, button: true, label: `Ring the ${name} bell`, cls: 'tappable bell' });
    b.addEventListener('click', () => {
      swing(b.firstChild, { amp: rand(20, 26), freq: 1.7, damp: 1.6, origin: '50% 6%' });
      sound.play('chime', { rate: [1, 1.12, 0.94, 1.06][BELLS.findIndex((x) => x[0] === name)] });
    });
    return b;
  });

  const hint = el('p', 'hint pill', art, { text: c.box_hint });
  hint.style.top = '80%';
  const skip = el('button', 'skip', art.parentElement, { type: 'button', text: c.skip, 'aria-label': 'Skip the box opening' });

  requestAnimationFrame(() => parrot.perchOn(bells[1], 0.45, 0.12));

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
    gsap.to([hint, skip, ring], { autoAlpha: 0, duration: 0.3 });
    seal.disabled = true;
    parrot.release();
    parrot.flyAway();

    if (fast || reduced) {
      gsap.to([seal, lid], { autoAlpha: 0, duration: fast ? 0.15 : 0.4 });
      flowers.forEach((m) => {
        m.show(1);
        m.style.visibility = 'visible';
      });
      gsap.fromTo(flowers, { autoAlpha: 0 }, { autoAlpha: 1, duration: fast ? 0.15 : 0.4 });
      await wait(fast ? 150 : 450);
      scroll.disabled = false;
      return finish();
    }

    // 1. the wax seal: pressed in, a shiver, it cracks, then the halves come apart
    sound.play('chime', { rate: 0.8, volume: 0.4 });
    await gsap
      .timeline()
      .to(seal, { scaleX: 1.04, scaleY: 0.9, duration: 0.09, ease: 'power2.in', transformOrigin: '50% 60%' })
      .to(seal, { keyframes: { x: [0, -2, 2, -1, 0] }, duration: 0.16, ease: 'none' })
      .call(() => {
        seal.show(1);
        crumbs(seal, art);
      })
      .to(seal, { scaleX: 1, scaleY: 1, duration: 0.35, ease: 'elastic.out(1, 0.5)' });
    await wait(260);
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
      // first each half hinges open at its outer edge, then it drops under gravity
      gsap
        .timeline()
        .to(h, { rotation: dir * 16, x: dir * W * 0.012, duration: 0.32, ease: 'power2.out', transformOrigin: side ? '100% 90%' : '0% 90%' })
        .add(() => {
          const vx = dir * rand(0.05, 0.08) * W, g = 2.8 * W, spin = dir * rand(50, 90);
          const x0 = gsap.getProperty(h, 'x'), r0 = gsap.getProperty(h, 'rotation');
          const p = { t: 0 };
          gsap.to(p, {
            t: 1,
            duration: 1,
            ease: 'none',
            onUpdate: () => gsap.set(h, { x: x0 + vx * p.t, y: 0.5 * g * p.t * p.t, rotation: r0 + spin * p.t, opacity: 1 - Math.max(0, (p.t - 0.55) / 0.45) }),
          });
        });
    });
    await wait(450);

    // 2. lid: lifted straight up (it grows a little as it comes towards us and
    //    its shadow spreads and softens), held for a beat, then carried off the
    //    top-right of the screen at a slight angle, fully visible the whole way.
    const H = art.offsetHeight;
    // make sure the tilted view is decoded, so the swap never shows an empty frame
    await Promise.all([...lid.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
    lid.style.zIndex = 30;
    gsap.set(lid, { transformOrigin: '50% 50%' });
    await gsap
      .timeline()
      .call(() => lid.show(1)) // the tilted view only while it first comes up
      .call(() => lid.show(0), null, 0.15)
      .to(lid, { y: -H * 0.07, scale: 1.06, duration: 0.75, ease: 'power2.out' }, 0)
      .fromTo(shadow, { opacity: 0.3, scale: 1, y: 0, filter: 'blur(5px)' }, { opacity: 0.5, scale: 1.1, y: H * 0.025, filter: 'blur(16px)', duration: 0.75, ease: 'power2.out' }, 0)
      .to({}, { duration: 0.3 }) // a beat in the air
      .addLabel('away')
      .to(lid, { x: W * 1.15, y: -H * 1.05, rotation: 9, duration: 0.95, ease: 'power2.in' }, 'away')
      .to(shadow, { opacity: 0, x: W * 0.15, duration: 0.45, ease: 'power1.in' }, 'away');
    lid.style.visibility = 'hidden';
    shadow.remove();

    // 3. marigolds dropped in from just above the box, two or three at a time,
    //    each spinning its own way and bouncing a little as it lands
    const order = gsap.utils.shuffle(flowers.slice());
    const startY = innerHeight * 0.25;
    let t0 = 0;
    for (let i = 0; i < order.length; ) {
      const n = Math.min(order.length - i, i % 2 ? 2 : 3);
      order.slice(i, i + n).forEach((m) => dropFlower(m, art, startY, t0 + rand(0, 0.08)));
      i += n;
      t0 += 0.24;
    }
    await wait((t0 - 0.24 + 0.08 + 0.55 + 0.3) * 1000);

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
