// S03 Couple in the jharokha: scroll opens the shutters on the couple.
import { layer, frames, el, src } from '../src/core/assets.js';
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
  // once a shutter has turned most of the way it is swapped for the painted
  // open shutter, folded back against the wall beside its hinge
  const OPEN_W = 26 * (285 / 326);
  const openL = layer(art, 'S03_shutter_left_open', { l: 24.5 - OPEN_W, t: 33, w: OPEN_W, h: 36, alt: '' });
  const openR = layer(art, 'S03_shutter_right_open', { l: 75.8, t: 33, w: OPEN_W, h: 36, alt: '' });

  // parrots on the ledge (left faces in, right is mirrored)
  const birds = [
    frames(art, ['S00_parrot_sit', 'S00_parrot_look'], { l: 9, t: 55.5, w: 11, alt: 'A parrot on the ledge' }),
    frames(art, ['S00_parrot_sit', 'S00_parrot_look'], { l: 80, t: 55.5, w: 11, alt: 'A parrot on the ledge', cls: 'mirror' }),
  ];

  const bushL = layer(art, 'S03_bush', { l: -3, t: 76, w: 27, alt: '' });
  const bushR = layer(art, 'S03_bush', { l: 76, t: 77, w: 27, alt: '', cls: 'mirror' });
  sway(bushL.firstChild, { amp: 2, period: 3.6, origin: '50% 100%' });
  sway(bushR.firstChild, { amp: 2, period: 4.1, origin: '50% 100%' });

  // the names sit in their own band above the jharokha (same red pattern),
  // so the panel never covers the dome
  const head = el('div', 's03-head', art.parentNode);
  art.parentNode.insertBefore(head, art);
  head.style.backgroundImage = `url(${src('S03_pattern')})`;
  const panel = el('div', 'panel s03-names', head);
  el('p', 'names', panel, { text: `${content.couple.bride} & ${content.couple.groom}` });
  el('p', 'sub', panel, { text: c.s03_line });


  // --- shutters, linked to scroll ------------------------------------------
  let turned = false;
  const turnHeads = (on) => {
    if (on === turned) return;
    turned = on;
    birds.forEach((b, i) => gsap.delayedCall(i * 0.25 + rand(0, 0.2), () => b.fade(on ? 1 : 0, 0.15)));
  };
  const turning = [shutL.firstChild, shutR.firstChild];
  gsap.set(turning, { transformPerspective: 700 });
  gsap.set(shutL.firstChild, { transformOrigin: '0% 50%' });
  gsap.set(shutR.firstChild, { transformOrigin: '0% 50%' }); // mirrored element: its left is the outer edge
  gsap.set(openL.firstChild, { transformOrigin: '100% 50%' });
  gsap.set(openR.firstChild, { transformOrigin: '0% 50%' });
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: art,
      start: 'top 60%',
      end: 'center 35%',
      scrub: reduced ? true : 1.2,
      onUpdate: (st) => turnHeads(st.progress > 0.85),
    },
  });
  if (reduced) {
    gsap.set([openL, openR], { autoAlpha: 0 });
    tl.to([shutL, shutR], { autoAlpha: 0, duration: 1 }).to([openL, openR], { autoAlpha: 1, duration: 1 }, 0);
  } else {
    const opened = [openL.firstChild, openR.firstChild];
    gsap.set(opened, { scaleX: 0.3, filter: 'brightness(0.78)', autoAlpha: 0 });
    // 1. each shutter turns on its hinge to about 75 degrees, getting a little darker as it turns away from the light
    tl.fromTo(turning, { rotationY: 0, filter: 'brightness(1)' }, { rotationY: -75, filter: 'brightness(0.78)', duration: 0.6, ease: 'power1.in' }, 0)
      // 2. swap to the open artwork, which carries on out from the hinge and brightens as it faces us again
      .set(turning, { autoAlpha: 0 }, 0.6)
      .set(opened, { autoAlpha: 1 }, 0.6)
      .to(opened, { scaleX: 1, filter: 'brightness(1)', duration: 0.4, ease: 'power1.out' }, 0.6)
      .fromTo(couple, { scale: 0.97 }, { scale: 1, duration: 1, ease: 'none' }, 0);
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
}
