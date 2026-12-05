// S03 Couple in the jharokha: scroll opens the shutters on the couple.
import { layer, frames, el } from '../src/core/assets.js';
import { gsap, ScrollTrigger, reduced, rand } from '../src/core/motion.js';
import { content } from '../src/core/guest.js';
import { petalsFrom, sway } from '../src/core/nature.js';
import { sound } from '../src/core/sound.js';

export function initS03({ art, parrot }) {
  const c = content.copy;
  layer(art, 'S03_bg', { l: 0, t: 0, w: 100, alt: '' });

  const couple = frames(art, ['S03_couple', 'S03_couple_look'], { cx: 50, t: 38.5, w: 47, button: true, label: `${content.couple.bride} and ${content.couple.groom}. Tap to say hello`, cls: 'tappable' });

  // two shutters, hinged on their outer edges, swing open in 3D as you scroll
  const shutL = layer(art, 'S03_shutter', { l: 24.5, t: 33, w: 26, h: 36, alt: '' });
  const shutR = layer(art, 'S03_shutter', { l: 49.8, t: 33, w: 26, h: 36, alt: '', cls: 'mirror' });
  [shutL, shutR].forEach((s) => el('div', 'shade', s));

  // parrots on the ledge (left faces in, right is mirrored)
  const birds = [
    frames(art, ['S00_parrot_sit', 'S00_parrot_look'], { l: 9, t: 55.5, w: 11, alt: 'A parrot on the ledge' }),
    frames(art, ['S00_parrot_sit', 'S00_parrot_look'], { l: 80, t: 55.5, w: 11, alt: 'A parrot on the ledge', cls: 'mirror' }),
  ];

  const bushL = layer(art, 'S03_bush', { l: -3, t: 76, w: 27, alt: '' });
  const bushR = layer(art, 'S03_bush', { l: 76, t: 77, w: 27, alt: '', cls: 'mirror' });
  sway(bushL.firstChild, { amp: 2, period: 3.6, origin: '50% 100%' });
  sway(bushR.firstChild, { amp: 2, period: 4.1, origin: '50% 100%' });

  const panel = el('div', 'panel s03-names', art);
  el('p', 'names', panel, { text: `${content.couple.bride} & ${content.couple.groom}` });
  el('p', 'sub', panel, { text: c.s03_line });

  const stamp = layer(art, 'S03_stamp', { cx: 72, cy: 76, w: 17, alt: '' });
  el('span', 'stamp-tag', stamp, { text: content.couple.hashtag });
  const mark = layer(art, 'S03_postmark', { cx: 79, cy: 74, w: 19, alt: '' });
  gsap.set([stamp, mark], { autoAlpha: 0 });

  // --- shutters, linked to scroll ------------------------------------------
  let turned = false;
  const turnHeads = (on) => {
    if (on === turned) return;
    turned = on;
    birds.forEach((b, i) => gsap.delayedCall(i * 0.25 + rand(0, 0.2), () => b.fade(on ? 1 : 0, 0.15)));
  };
  gsap.set([shutL.firstChild, shutR.firstChild], { transformPerspective: 700 });
  gsap.set(shutL.firstChild, { transformOrigin: '0% 50%' });
  gsap.set(shutR.firstChild, { transformOrigin: '0% 50%' }); // mirrored element: its left is the outer edge
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: art,
      start: 'top 70%',
      end: 'center 45%',
      scrub: reduced ? true : 1.2,
      onUpdate: (st) => turnHeads(st.progress > 0.85),
    },
  });
  if (reduced) {
    tl.to([shutL, shutR], { autoAlpha: 0, duration: 1 });
  } else {
    tl.to([shutL.firstChild, shutR.firstChild], { rotationY: -118, duration: 1, ease: 'power1.inOut' }, 0)
      .to([shutL.querySelector('.shade'), shutR.querySelector('.shade')], { opacity: 0.55, duration: 1, ease: 'power1.in' }, 0)
      .fromTo(couple, { scale: 0.97, filter: 'brightness(0.75)' }, { scale: 1, filter: 'brightness(1)', duration: 1, ease: 'none' }, 0);
  }

  // --- tap the couple ------------------------------------------------------
  let back;
  couple.addEventListener('click', () => {
    couple.fade(1, 0.2);
    petalsFrom(couple, { count: 30 });
    sound.play('petal');
    gsap.fromTo(couple, { y: 0 }, { y: -art.offsetHeight * 0.006, duration: 0.25, yoyo: true, repeat: 1, ease: 'sine.inOut' });
    clearTimeout(back);
    back = setTimeout(() => couple.fade(0, 0.35), 2000);
  });

  // --- stamp drops onto the scene, then the postmark thuds ------------------
  ScrollTrigger.create({
    trigger: stamp,
    start: 'top 85%',
    once: true,
    onEnter: () => {
      if (reduced) return gsap.to([stamp, mark], { autoAlpha: 1, duration: 0.4 });
      const H = art.offsetHeight;
      gsap
        .timeline({ delay: 0.2 })
        .fromTo(stamp, { autoAlpha: 0, y: -H * 0.25, rotation: -28, scale: 1.15 }, { autoAlpha: 1, y: 0, rotation: 7, scale: 1, duration: 0.85, ease: 'power2.in' })
        .to(stamp, { x: 3, rotation: 6, duration: 0.25, ease: 'power2.out' })
        .fromTo(mark, { autoAlpha: 0, scale: 1.7 }, { autoAlpha: 0.9, scale: 1, duration: 0.16, ease: 'power4.in' }, '+=0.15')
        .to(stamp, { y: 2, duration: 0.06, yoyo: true, repeat: 1 }, '<0.14');
    },
  });

  parrot.guide(couple, 0.92, 0.05);
}
