// E1 Haldi: tap the bowl, the haldi splashes onto the couple and runs off, and the details card turns yellow.
import { layer, frames, el } from '../src/core/assets.js';
import { gsap, reduced, rand } from '../src/core/motion.js';
import { sound } from '../src/core/sound.js';
import { content } from '../src/core/guest.js';
import { sway } from '../src/core/nature.js';

/** Haldi drops thrown off the splash: up and out, then down under gravity. */
function droplets(art, at, W, H) {
  for (let i = 0; i < 14; i++) {
    const d = el('span', 'haldi-drop', art, { 'aria-hidden': 'true' });
    const size = rand(0.012, 0.03) * W;
    Object.assign(d.style, { width: size + 'px', height: size + 'px' });
    const a = rand(-Math.PI, 0), sp = rand(0.35, 0.8) * W;
    const vx = Math.cos(a) * sp, vy = Math.sin(a) * sp, g = 2.4 * W;
    const x0 = W / 2 + at.x, y0 = H / 2 + at.y;
    const p = { t: 0 };
    gsap.to(p, {
      t: 1,
      duration: 1,
      ease: 'none',
      onUpdate: () => {
        const t = p.t;
        gsap.set(d, { x: x0 + vx * t, y: y0 + vy * t + 0.5 * g * t * t, scaleY: 1 + Math.min(0.8, (vy + g * t) / W) * 0.5, opacity: 1 - Math.max(0, (t - 0.6) / 0.4) });
      },
      onComplete: () => d.remove(),
    });
  }
}

export function initE1({ art, parrot, card }) {
  const c = content.copy;
  layer(art, 'E1_bg', { l: 0, t: 0, w: 100, alt: '' });
  // garlands hang from the top and drift in the breeze
  const s1 = layer(art, 'E1_strings', { l: 4, t: -2, w: 40, alt: '' });
  const s2 = layer(art, 'E1_strings', { l: 56, t: -3, w: 40, alt: '', cls: 'mirror' });
  sway(s1.firstChild, { amp: 2.2, period: 4.2, origin: '50% 0%', hang: true });
  sway(s2.firstChild, { amp: 2.2, period: 4.9, origin: '50% 0%', hang: true });

  const title = el('div', 'panel e-title', art);
  el('h2', 'heading', title, { text: c.haldi_title });
  el('p', 'note', title, { text: c.haldi_hint });

  const couple = frames(art, ['E1_couple', 'E1_couple_haldi'], { cx: 48, t: 30, w: 82, alt: `${content.couple.bride} and ${content.couple.groom} at their haldi` });
  const bowl = frames(art, ['E1_bowl', 'E1_bowl_splash'], { cx: 72, cy: 85, w: 34, button: true, label: 'Tap the haldi bowl', cls: 'tappable' });
  const splash = frames(art, ['E1_splash_small', 'E1_splash_medium', 'E1_splash_medium_2', 'E1_splash_full'], { cx: 50, cy: 50, w: 100, h: 100 });
  splash.style.zIndex = 30;
  splash.style.pointerEvents = 'none';
  gsap.set(splash, { autoAlpha: 0 });

  // the bowl's surface ripples gently to invite a tap
  const idle = reduced ? null : gsap.to(bowl, { y: -3, rotation: 0.8, duration: 1.3, yoyo: true, repeat: -1, ease: 'sine.inOut' });

  let done = false;
  bowl.addEventListener('click', () => {
    if (done) return;
    done = true;
    idle && idle.kill();
    bowl.disabled = true;
    sound.play('petal', { rate: 0.6 });
    if (reduced) {
      bowl.show(1);
      couple.fade(1, 0.4);
      card.classList.add('lit');
      return;
    }
    const W = art.offsetWidth, H = art.offsetHeight;
    // splash box is centred on the art; offsets are from the centre
    const bowlAt = { x: (0.72 - 0.5) * W, y: (0.8 - 0.5) * H };
    const hit = { x: (0.48 - 0.5) * W, y: (0.5 - 0.5) * H }; // the couple
    gsap
      .timeline()
      // the bowl jolts, the haldi leaps out of it
      .to(bowl, { y: -8, scaleY: 0.94, duration: 0.1, ease: 'power2.out' })
      .call(() => bowl.fade(1, 0.1))
      .to(bowl, { y: 0, scaleY: 1, duration: 0.6, ease: 'elastic.out(1, 0.35)' })
      // a small blob flies up in an arc and spreads as it lands on the couple:
      // fast at first, slowing as it spreads, like real liquid
      .set(splash, { autoAlpha: 1, x: bowlAt.x, y: bowlAt.y, scale: 0.1, rotation: rand(-25, 25), transformOrigin: '50% 50%' }, 0.06)
      .to(splash, { x: hit.x, duration: 0.42, ease: 'power1.out' }, 0.06)
      .to(splash, { y: hit.y - H * 0.04, duration: 0.24, ease: 'power2.out' }, 0.06)
      .to(splash, { y: hit.y, duration: 0.18, ease: 'power2.in' }, 0.3)
      .to(splash, { scale: 0.62, rotation: 0, duration: 0.5, ease: 'expo.out' }, 0.34)
      .call(() => splash.fade(1, 0.08), null, 0.36)
      .call(() => splash.fade(2, 0.1), null, 0.44)
      .call(() => splash.fade(3, 0.12), null, 0.54)
      .call(() => droplets(art, hit, W, H), null, 0.4)
      // under the splash the couple is now covered in haldi
      .call(() => couple.fade(1, 0.4), null, 0.6)
      // the splash sags and runs down under gravity, thinning as it goes
      .to(splash, { y: hit.y + H * 0.12, scaleY: 1.06, duration: 0.9, ease: 'power2.in' }, 0.75)
      .to(splash, { autoAlpha: 0, duration: 0.55, ease: 'power1.in' }, 0.95)
      .call(() => card.classList.add('lit'), null, 1.3);
  });

}
