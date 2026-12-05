// E3 Sangeet: curtains part with the scroll, lights come on bulb by bulb, the cassette plays.
import { layer, frames, el } from '../src/core/assets.js';
import { gsap, reduced } from '../src/core/motion.js';
import { sound } from '../src/core/sound.js';
import { content } from '../src/core/guest.js';

const BEAT = 0.45; // seconds per dance step
const BULBS = 6; // bulbs per string, left to right

export function initE3({ art, parrot }) {
  const c = content.copy;
  layer(art, 'E3_bg', { l: 0, t: 0, w: 100, alt: '' });

  const title = el('h2', 'heading outlined e3-title', art, { text: c.sangeet_title });
  const dancers = frames(art, ['E3_dance_1', 'E3_dance_2', 'E3_dance_3'], { cx: 50, t: 33, w: 74, alt: `${content.couple.bride} and ${content.couple.groom} dancing` });

  // spotlight: a big soft-edged dark sheet with a round hole, moved with transforms only
  const clip = el('div', 'spot-clip', art);
  const spot = el('div', 'spot', clip);
  gsap.set(spot, { xPercent: -50, yPercent: -50, x: art.offsetWidth * 0.5, y: art.offsetHeight * 0.42, opacity: 0 });

  const lightsOff = layer(art, 'E3_lights_off', { l: 6, t: 4, w: 88, alt: '' });
  const lightsOn = layer(art, 'E3_lights_on', { l: 6, t: 4, w: 88, alt: '', cls: 'glowing' });
  gsap.set(lightsOn, { clipPath: 'inset(0 100% 0 0)' });

  // curtains: closed panels slide out to the wings, the gathered "open" art takes over at the end
  const H = 76;
  const cl = layer(art, 'E3_curtain_left_closed', { l: 2, t: 6, w: 53, h: H, alt: '' });
  const cr = layer(art, 'E3_curtain_right_closed', { l: 48, t: 6, w: 50, h: H, alt: '' });
  const ol = layer(art, 'E3_curtain_left_open', { l: 2, t: 6, w: 26, h: H, alt: '' });
  const or = layer(art, 'E3_curtain_right_open', { l: 69, t: 6, w: 29, h: H, alt: '' });
  gsap.set([ol, or], { autoAlpha: 0 });

  const cassette = layer(art, 'E3_cassette', { cx: 22, cy: 87, w: 27, button: true, label: 'Play the sangeet music', cls: 'tappable cassette' });
  cassette.setAttribute('aria-pressed', 'false');
  const reels = [0.27, 0.73].map((x) => {
    const r = layer(cassette, 'E3_cassette_reel', { l: x * 100 - 9, t: 22, w: 18, h: 30, alt: '' });
    r.style.pointerEvents = 'none';
    return r;
  });
  const hint = el('p', 'note outlined e3-hint', art, { text: c.sangeet_hint });

  // --- scroll: curtains part, bulbs light ----------------------------------
  const tl = gsap.timeline({
    scrollTrigger: { trigger: art, start: 'top 75%', end: 'center 40%', scrub: reduced ? true : 1.4 },
  });
  if (reduced) {
    tl.to([cl, cr], { autoAlpha: 0, duration: 1 }, 0).to([ol, or], { autoAlpha: 1, duration: 1 }, 0).set(lightsOn, { clipPath: 'inset(0 0% 0 0)' }, 1);
  } else {
    // cloth bunches up as it is drawn: the panels move outwards and narrow from their outer edge
    tl.to(cl, { xPercent: -42, scaleX: 0.55, transformOrigin: '0% 50%', duration: 1, ease: 'power1.inOut' }, 0)
      .to(cr, { xPercent: 42, scaleX: 0.55, transformOrigin: '100% 50%', duration: 1, ease: 'power1.inOut' }, 0)
      .to([ol, or], { autoAlpha: 1, duration: 0.25 }, 0.75)
      .to([cl, cr], { autoAlpha: 0, duration: 0.25 }, 0.78)
      .fromTo(dancers, { filter: 'brightness(0.55)' }, { filter: 'brightness(1)', duration: 0.6, ease: 'none' }, 0.4)
      .to(spot, { opacity: 1, duration: 0.3 }, 0.9);
    const bulbs = { n: 0 };
    tl.to(bulbs, {
      n: BULBS,
      duration: 0.6,
      ease: 'none',
      onUpdate: () => {
        const k = Math.floor(bulbs.n + 0.001);
        lightsOn.style.clipPath = `inset(0 ${100 - (k / BULBS) * 100}% 0 0)`;
      },
    }, 0.35);
  }

  // --- spotlight follows the finger (eases after it, like a stage operator) ---
  const sx = gsap.quickTo(spot, 'x', { duration: 0.6, ease: 'power3.out' });
  const sy = gsap.quickTo(spot, 'y', { duration: 0.6, ease: 'power3.out' });
  art.addEventListener('pointermove', (e) => {
    const r = art.getBoundingClientRect();
    sx(e.clientX - r.left);
    sy(Math.min(e.clientY - r.top, r.height * 0.8));
  });
  art.addEventListener('pointerleave', () => {
    sx(art.offsetWidth * 0.5);
    sy(art.offsetHeight * 0.42);
  });

  // --- cassette: music, spinning reels, dancing --------------------------------
  let playing = false;
  let dance = null;
  const spins = reels.map((r) => gsap.to(r.firstChild, { rotation: 360, duration: 1.6, ease: 'none', repeat: -1, paused: true }));
  cassette.addEventListener('click', () => {
    playing = !playing;
    cassette.setAttribute('aria-pressed', String(playing));
    cassette.setAttribute('aria-label', playing ? 'Stop the music' : 'Play the sangeet music');
    gsap.to(hint, { autoAlpha: 0, duration: 0.3 });
    if (playing) {
      sound.play('sangeet');
      spins.forEach((s) => gsap.to(s, { timeScale: 1, duration: 0.4, onStart: () => s.play() }));
      let step = 0;
      dance = gsap.timeline({ repeat: -1 });
      for (let i = 0; i < 4; i++) {
        dance
          .call(() => dancers.fade(++step % 3, 0.1), null, i * BEAT)
          .to(dancers, { y: -art.offsetHeight * 0.008, duration: BEAT * 0.4, ease: 'sine.out' }, i * BEAT)
          .to(dancers, { y: 0, duration: BEAT * 0.6, ease: 'sine.in' }, i * BEAT + BEAT * 0.4);
      }
    } else {
      sound.stop('sangeet');
      spins.forEach((s) => gsap.to(s, { timeScale: 0, duration: 0.8, ease: 'power2.out', onComplete: () => s.pause() }));
      if (dance) dance.kill();
      gsap.to(dancers, { y: 0, duration: 0.3 });
      dancers.fade(0, 0.2);
    }
  });
  sound.listeners.add((on) => !on && playing && cassette.click());

  parrot.guide(cassette, 1.0, -0.4);
  return { title };
}
