// E1 Haldi: tap the bowl, a haldi splash fills the screen, then shrinks into the details card.
import { layer, frames, el } from '../src/core/assets.js';
import { gsap, reduced, rand } from '../src/core/motion.js';
import { sound } from '../src/core/sound.js';
import { content } from '../src/core/guest.js';
import { sway } from '../src/core/nature.js';

export function initE1({ art, parrot, card }) {
  const c = content.copy;
  layer(art, 'E1_bg', { l: 0, t: 0, w: 100, alt: '' });
  // garlands hang from the top and drift in the breeze
  const s1 = layer(art, 'E1_strings', { l: 4, t: -2, w: 40, alt: '' });
  const s2 = layer(art, 'E1_strings', { l: 56, t: -3, w: 40, alt: '', cls: 'mirror' });
  sway(s1.firstChild, { amp: 1.6, period: 3.8, origin: '50% 0%' });
  sway(s2.firstChild, { amp: 1.6, period: 4.4, origin: '50% 0%' });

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
    const from = { x: (0.72 - 0.5) * W, y: (0.8 - 0.5) * H };
    const cr = card.getBoundingClientRect(), ar = art.getBoundingClientRect();
    const to = { x: cr.left + cr.width / 2 - (ar.left + W / 2), y: cr.top + cr.height / 2 - (ar.top + H / 2) };
    gsap
      .timeline()
      // the bowl jolts, haldi leaps out
      .to(bowl, { y: -8, scaleY: 0.94, duration: 0.12, ease: 'power2.out' })
      .call(() => bowl.fade(1, 0.1))
      .to(bowl, { y: 0, scaleY: 1, duration: 0.6, ease: 'elastic.out(1, 0.35)' })
      // the splash flies up and spreads like liquid, slowing as it spreads
      .set(splash, { autoAlpha: 1, x: from.x, y: from.y, scale: 0.12, rotation: rand(-20, 20) }, 0.08)
      .to(splash, { x: 0, y: 0, scale: 0.75, rotation: 0, duration: 0.55, ease: 'power3.out' }, 0.08)
      .call(() => splash.fade(1, 0.15), null, 0.22)
      .call(() => splash.fade(2, 0.15), null, 0.42)
      .call(() => splash.fade(3, 0.2), null, 0.6)
      .to(splash, { scale: 2.6, duration: 0.7, ease: 'power2.in' }, 0.62)
      // hidden under the splash, the couple turns yellow
      .call(() => couple.show(1), null, 1.3)
      .to(splash, { scale: 2.6, duration: 0.25 }, 1.32)
      // and it gathers itself into the card
      .to(splash, { x: to.x, y: to.y, scale: (cr.width / W) * 1.1, duration: 0.9, ease: 'power3.inOut' }, 1.55)
      .call(() => card.classList.add('lit'), null, 2.25)
      .to(splash, { autoAlpha: 0, duration: 0.35 }, 2.3)
      .to(card, { scale: 1.03, duration: 0.2, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 2.3);
  });

  parrot.guide(bowl, 0.95, -0.15);
}
