// E4 Wedding, three screens: the car arrives, the baraat, the pheras.
import { layer, frames, el, src } from '../src/core/assets.js';
import { gsap, ScrollTrigger, Draggable, reduced, rand, wait } from '../src/core/motion.js';
import { sound } from '../src/core/sound.js';
import { content, formatDate, formatTime } from '../src/core/guest.js';
import { petalsFrom, lightDiya } from '../src/core/nature.js';
import { lockScroll, unlockScroll } from '../src/core/lock.js';

// Car timing (seconds). Adjust these to match the reference reel.
// The whole arrival (drive in, stop, door, groom out, gates open) is about 6 s.
const CAR = { drive: 2.0, brake: 0.6, door: 0.35, step: 0.3, gates: 1.6 };
// Sizes are to scale: the groom (with his safa) stands about a quarter taller than the car.
const CAR_W = 70; // % of the art width
const GROOM_H = 25; // % of the art height
const DOOR_X = 0.6; // where the door opens, as a fraction of the car image
const CAR_BOTTOM = 85; // wheels touch the road here (% of art height)
// the groom walks forwards and to the right, away from the car, so there is
// space between them: from the door to this spot (feet, % of the art)
const GROOM_TO = { x: 80, feet: 90, scale: 1.08 };
const ROUNDS = 7;

export function initE4({ arts, parrot, ev, card }) {
  // the gate keeps its road (room below the groom); the baraat gets a short
  // cream band for its title, with a toran over each seam
  arts[0].classList.add('e4-gate');
  arts[1].classList.add('e4-baraat');
  const head = el('div', 'sec-head e4-baraat-head', arts[1].parentNode);
  arts[1].parentNode.insertBefore(head, arts[1]);
  el('img', 'toran', head, { src: src('S00_toran'), alt: '', 'aria-hidden': 'true', loading: 'lazy' });
  el('h2', 'heading e4-baraat-title', head, { text: content.copy.baraat_title });
  el('p', 'note e4-baraat-hint', head, { text: content.copy.baraat_hint });
  el('img', 'toran', arts[2], { src: src('S00_toran'), alt: '', 'aria-hidden': 'true', loading: 'lazy' });
  car(arts[0], parrot, ev);
  baraat(arts[1], parrot);
  pheras(arts[2]);
}

/* ------------------------------------------------------------------ car -- */
function car(art, parrot, ev) {
  const c = content.copy;
  layer(art, 'E4_bg_gate', { l: 0, t: 0, w: 100, alt: '' });
  const inArch = el('div', 'arch-text', art);
  el('h2', 'heading', inArch, { text: c.wedding_title });
  el('p', 'note', inArch, { text: `${formatDate(ev)} · ${formatTime(ev)}` });
  el('p', 'note small', inArch, { text: ev.venue });

  const gL = layer(art, 'E4_gate_left', { l: 24.5, t: 34, w: 26, h: 48, alt: '' });
  const gR = layer(art, 'E4_gate_right', { l: 49.5, t: 34, w: 26, h: 48, alt: '' });
  gsap.set([gL.firstChild, gR.firstChild], { transformPerspective: 900 });
  gsap.set(gL.firstChild, { transformOrigin: '0% 50%' });
  gsap.set(gR.firstChild, { transformOrigin: '100% 50%' });

  // car = wheels + body, moved as one; the body pitches on its springs
  const carW = CAR_W, carH = (carW * 421) / 800 / 1.5, carL = 2;
  const rig = el('div', 'layer car-rig', art);
  Object.assign(rig.style, { left: carL + '%', top: CAR_BOTTOM - carH + '%', width: carW + '%', height: carH + '%' });
  const wheels = [21.8, 81.8].map((x) => {
    const w = layer(rig, 'E4_wheel', { l: x - 8, t: 87 - 15.2, w: 16, h: 30.4, alt: '' });
    return w.firstChild;
  });
  const body = frames(rig, ['E4_car_body', 'E4_car_door_open'], { l: 0, t: 0, w: 100, h: 100, alt: 'A white wedding car decorated with marigolds' });
  const groomW = (GROOM_H * 1.5 * 372) / 800;
  const doorX = carL + carW * DOOR_X; // % of art width
  const groom = frames(art, ['E4_groom_step_1', 'E4_groom_step_2'], { cx: doorX, t: CAR_BOTTOM + 1 - GROOM_H, w: groomW, alt: `${content.couple.groom} in a sherwani and safa` });
  groom.style.zIndex = 7; // in front of the car
  gsap.set(groom, { autoAlpha: 0 });

  const W = () => art.offsetWidth;
  const wheelD = () => W() * carW * 0.16 / 100;

  let skipped = false;
  const gates = () => {
    sound.play('chime', { rate: 0.7 });
    // the doors swing inwards, into the palace, on their outer hinges. They stop
    // short of 90 degrees so we never see their (mirrored) backs.
    gsap.fromTo(gL.firstChild, { rotationY: 0, filter: 'brightness(1)' }, { rotationY: 70, filter: 'brightness(0.8)', duration: CAR.gates, ease: 'power2.inOut' });
    gsap.fromTo(gR.firstChild, { rotationY: 0, filter: 'brightness(1)' }, { rotationY: -70, filter: 'brightness(0.8)', duration: CAR.gates, ease: 'power2.inOut' });
    gsap.fromTo(inArch, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.8, delay: CAR.gates * 0.55 });
    return wait(CAR.gates * 1000);
  };
  /** Everything where the arrival leaves it (used by Skip and reduced motion). */
  function finalState() {
    gsap.killTweensOf([rig, body, groom, gL.firstChild, gR.firstChild, inArch]);
    gsap.set(rig, { x: 0 });
    gsap.set(body, { rotation: 0, y: 0 });
    body.show(1);
    groom.show(0);
    gsap.set(groom, { autoAlpha: 1, x: ((GROOM_TO.x - doorX) / 100) * art.offsetWidth, y: ((GROOM_TO.feet - CAR_BOTTOM - 1) / 100) * art.offsetHeight, scale: GROOM_TO.scale, transformOrigin: '50% 100%' });
    gsap.set(gL.firstChild, { rotationY: 70, filter: 'brightness(0.8)' });
    gsap.set(gR.firstChild, { rotationY: -70, filter: 'brightness(0.8)' });
    gsap.set(inArch, { autoAlpha: 1, y: 0 });
  }

  async function play() {
    if (reduced) return finalState();
    const start = -W() * 1.1;
    gsap.set(rig, { x: start });
    let puffT = 0;
    // drive in, easing off the accelerator, wheels rolling without slipping
    await gsap.to(rig, {
      x: 0,
      duration: CAR.drive,
      ease: 'power3.out',
      onUpdate() {
        const x = gsap.getProperty(rig, 'x');
        const rot = (x / (Math.PI * wheelD())) * 360;
        wheels.forEach((w) => gsap.set(w, { rotation: rot }));
        const speed = 1 - this.progress();
        if (speed > 0.25 && performance.now() - puffT > 160) {
          puffT = performance.now();
          dust(art, rig, speed);
        }
      },
    });
    if (skipped) return;
    // braking: the nose dips on the front springs, then rocks back and settles
    await gsap
      .timeline()
      .to(body, { rotation: 1.8, y: 2, transformOrigin: '85% 95%', duration: 0.14, ease: 'power2.out' })
      .to(body, { rotation: 0, y: 0, duration: CAR.brake, ease: 'elastic.out(1, 0.35)' });
    if (skipped) return;
    body.fade(1, CAR.door);
    await wait(CAR.door * 1000 + 100);
    if (skipped) return;
    // the groom steps down out of the car, then walks forwards and to the
    // right, clear of it, at an even pace. His legs follow the distance he
    // covers, so the steps never slide.
    const Wpx = W(), Hpx = art.offsetHeight;
    const dx = ((GROOM_TO.x - doorX) / 100) * Wpx;
    const dy = ((GROOM_TO.feet - (CAR_BOTTOM + 1)) / 100) * Hpx;
    const stepLen = Wpx * 0.05;
    const dist = Math.hypot(dx, dy);
    groom.show(0);
    gsap.set(groom, { x: 0, y: Hpx * 0.02, scale: 0.96, transformOrigin: '50% 100%' });
    await gsap
      .timeline()
      .to(groom, { autoAlpha: 1, duration: 0.25 })
      .call(() => groom.show(1), null, 0.12)
      .to(groom, { y: 0, scale: 1, duration: 0.35, ease: 'power1.in' }, 0.12)
      .call(() => groom.show(0));
    if (skipped) return;
    const walk = { d: 0 };
    const walkDur = (dist / stepLen) * CAR.step;
    // the gates start to open while he is halfway there
    const opened = wait(walkDur * 500).then(() => !skipped && gates());
    await gsap.to(walk, {
      d: dist,
      duration: walkDur,
      ease: 'none',
      onUpdate: () => {
        const f = walk.d / dist;
        const n = walk.d / stepLen;
        const fr = Math.floor(n) % 2;
        if (fr !== groom.current) groom.show(fr);
        gsap.set(groom, {
          x: dx * f,
          y: dy * f - Math.abs(Math.sin(Math.PI * n)) * Hpx * 0.005,
          scale: 1 + (GROOM_TO.scale - 1) * f,
        });
      },
    });
    if (skipped) return;
    groom.show(0);
    await opened;
  }
  gsap.set(inArch, { autoAlpha: reduced ? 1 : 0 });
  gsap.set(rig, { x: -W() * 1.1 });

  // The arrival starts once the gate screen is fully in view; the page holds
  // still on it until the gates are open. "Skip" jumps to the end.
  const skip = el('button', 'mini-skip car-skip', art, { type: 'button', text: c.skip, 'aria-label': 'Skip the car arrival' });
  gsap.set(skip, { autoAlpha: 0 });
  let release = null;
  skip.addEventListener('click', () => {
    if (skipped) return;
    skipped = true;
    finalState();
    release && release();
  });
  ScrollTrigger.create({
    trigger: art,
    start: () => (art.offsetHeight <= innerHeight ? 'bottom bottom' : 'top top'),
    once: true,
    onEnter: async () => {
      // a jump past the scene (menu, link) shows it finished, without holding the page
      const r = art.getBoundingClientRect();
      if (reduced || r.bottom < 0 || r.top > innerHeight) return finalState();
      lockScroll();
      // settle the screen on the scene (centred) before the car comes in
      const y = art.getBoundingClientRect().top + scrollY - Math.max(0, (innerHeight - art.offsetHeight) / 2);
      gsap.to(window, { scrollTo: { y, autoKill: false }, duration: 0.35, ease: 'power2.out' });
      gsap.to(skip, { autoAlpha: 1, duration: 0.4, delay: 0.6 });
      await Promise.race([play(), new Promise((r) => (release = r))]);
      gsap.to(skip, { autoAlpha: 0, duration: 0.3 });
      unlockScroll();
    },
  });
}

function dust(art, rig, speed) {
  const r = rig.getBoundingClientRect(), a = art.getBoundingClientRect();
  const p = layer(art, 'E4_dust', { l: 0, t: 0, w: 16, alt: '', lazy: false });
  p.style.pointerEvents = 'none';
  p.style.zIndex = 4;
  const x = r.left - a.left + r.width * 0.02 - p.offsetWidth * 0.8;
  const y = r.bottom - a.top - p.offsetHeight * 1.1;
  gsap
    .timeline({ onComplete: () => p.remove() })
    .fromTo(p, { x, y, scale: 0.3, autoAlpha: 0.9 * speed }, { x: x - a.width * 0.08, y: y - a.height * 0.02, scale: 1.1, duration: 1, ease: 'power2.out' })
    .to(p, { autoAlpha: 0, duration: 0.5 }, 0.5);
}

/* --------------------------------------------------------------- baraat -- */
function baraat(art, parrot) {
  const c = content.copy;
  layer(art, 'E4_bg_baraat', { l: 0, t: 0, w: 100, alt: '' });

  const troupe = el('div', 'layer troupe', art);
  Object.assign(troupe.style, { left: 0, top: 0, width: '100%', height: '100%' });
  const players = [
    ['trumpet', 2, { x: 0.98, y: 0.17 }, () => sound.play('trumpet')],
    ['drum', 28, { x: 0.8, y: 0.58 }, () => sound.play('dholak', { rate: 1.15 })],
    ['tuba', 54, { x: 0.82, y: 0.12 }, () => sound.play('trumpet', { rate: 0.55 })],
  ].map(([name, l, bell, play], i) => {
    const f = frames(troupe, [`E4_band_${name}_1`, `E4_band_${name}_2`], { l, t: 51, w: 24, button: true, label: `Tap the ${name} player`, cls: 'tappable' });
    f.addEventListener('click', () => {
      play();
      blast(art, f, bell);
      gsap.fromTo(f.children[f.current], { rotation: 0 }, { keyframes: { rotation: [0, -4, 3, 0] }, duration: 0.4, transformOrigin: '50% 100%' });
    });
    return { f, phase: i * 0.33 };
  });

  // marching tied to the scroll: they cross the screen, stepping as you scroll
  ScrollTrigger.create({
    trigger: art,
    start: 'top bottom',
    end: 'bottom top',
    scrub: reduced ? true : 0.6,
    onUpdate: (st) => {
      const p = st.progress;
      gsap.set(troupe, { xPercent: -38 + p * 62 });
      if (reduced) return;
      players.forEach(({ f, phase }) => {
        const s = p * 34 + phase;
        const fr = Math.floor(s) % 2;
        if (fr !== f.current) f.show(fr);
        gsap.set(f, { y: -Math.abs(Math.sin(s * Math.PI)) * art.offsetHeight * 0.008 });
      });
    },
  });
}

function blast(art, player, bell) {
  const b = player.getBoundingClientRect(), a = art.getBoundingClientRect();
  const p = layer(art, 'E4_blast', { l: 0, t: 0, w: 26, alt: '', lazy: false });
  p.style.zIndex = 12;
  p.style.pointerEvents = 'none';
  const x = b.left - a.left + b.width * bell.x;
  const y = b.top - a.top + b.height * bell.y - p.offsetHeight / 2;
  gsap
    .timeline({ onComplete: () => p.remove() })
    .fromTo(p, { x, y, scale: 0.1, autoAlpha: 1, transformOrigin: '0% 50%' }, { scale: 1.15, duration: 0.35, ease: 'back.out(2.5)' })
    .to(p, { x: x + a.width * 0.04, autoAlpha: 0, scale: 1.3, duration: 0.5, ease: 'power1.in' }, 0.35);
}

/* --------------------------------------------------------------- pheras -- */
function pheras(art) {
  const c = content.copy;
  art.classList.add('cream');
  el('h2', 'heading e4-pheras-title', art, { text: c.pheras_title });
  layer(art, 'E4_bg_mandap', { l: 0, t: 6, w: 100, alt: 'A wedding mandap with marigold pillars' });

  // the fire: the brass kund and its logs stay still; only the flames above
  // them change shape (the three flame drawings, crossfaded) and sway
  const fire = frames(art, ['E4_agni_1', 'E4_agni_2', 'E4_agni_3'], { cx: 50, t: 70, w: 18, alt: 'The sacred fire' });
  fire.style.zIndex = 5;
  const FIRE_CUT = 55; // % from the top where the flames meet the kund
  const flames = [...fire.children];
  flames.forEach((f) => (f.style.clipPath = `inset(0 0 ${100 - FIRE_CUT}% 0)`));
  const kund = flames[0].cloneNode();
  kund.removeAttribute('alt');
  kund.classList.remove('off');
  kund.style.clipPath = `inset(${FIRE_CUT}% 0 0 0)`;
  kund.style.zIndex = 3;
  fire.appendChild(kund);
  if (!reduced) {
    let i = 0;
    const lick = () => {
      fire.fade((i = (i + 1 + Math.floor(Math.random() * 2)) % 3), rand(0.18, 0.3));
      gsap.to(flames, { scaleY: rand(0.95, 1.05), skewX: rand(-2.5, 2.5), duration: rand(0.25, 0.4), ease: 'sine.inOut', transformOrigin: `50% ${FIRE_CUT}%` });
      gsap.delayedCall(rand(0.25, 0.4), lick);
    };
    lick();
  }

  const walker = frames(art, ['E4_pheras_walk_1', 'E4_pheras_walk_2', 'E4_pheras_back'], { l: 0, t: 0, w: 34, alt: 'The couple walking around the fire' });
  gsap.set(walker, { xPercent: -50, yPercent: -100 });

  // progress: seven small diyas at the bottom; one lights as each phera is completed
  const diyas = Array.from({ length: ROUNDS }, (_, i) => frames(art, ['S02_diya_off', 'S02_diya_on', 'S02_diya_flicker'], { cx: 23 + i * 9, t: 95, w: 6, alt: '' }));

  const knot = frames(art, ['E4_gathbandhan_loose', 'E4_gathbandhan_tied'], { cx: 50, cy: 90.5, w: 40, alt: 'The gathbandhan scarf' });
  const handle = el('button', 'knot-handle', art, { type: 'button', 'aria-label': 'Drag the scarf end to the other end to tie the knot' });
  handle.setAttribute('data-allow-touch', '');
  const hint = el('p', 'note e4-knot-hint', art, { text: c.pheras_hint });

  // --- tie the knot ----------------------------------------------------------
  let tied = false;
  const place = () => {
    const k = knot.getBoundingClientRect(), a = art.getBoundingClientRect();
    gsap.set(handle, { left: k.right - a.left - handle.offsetWidth / 2, top: k.top - a.top + k.height * 0.45 - handle.offsetHeight / 2, x: 0 });
  };
  requestAnimationFrame(place);
  window.addEventListener('resize', () => !tied && place());
  function tie() {
    if (tied) return;
    tied = true;
    knotDrag && knotDrag.disable();
    gsap.to(handle, { autoAlpha: 0, duration: 0.2 });
    gsap.to(hint, { autoAlpha: 0, duration: 0.3 });
    gsap.to(knot.children[0], { scaleX: 1, duration: 0.2 });
    knot.fade(1, 0.25);
    gsap.fromTo(knot, { scale: 1.08 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.4)' });
    petalsFrom(knot, { count: 18, size: 0.7, power: 0.7 });
    sound.play('chime', { rate: 1.3 });
  }
  const knotDrag = Draggable.create(handle, {
    type: 'x',
    onDrag() {
      const k = knot.offsetWidth;
      const f = gsap.utils.clamp(0.55, 1, 1 + this.x / k);
      gsap.set(knot.children[0], { scaleX: f, transformOrigin: '0% 50%' });
    },
    onRelease() {
      if (this.x < -knot.offsetWidth * 0.35) tie();
      else {
        gsap.to(handle, { x: 0, duration: 0.5, ease: 'back.out(2)' });
        gsap.to(knot.children[0], { scaleX: 1, duration: 0.5, ease: 'back.out(2)' });
      }
    },
  })[0];
  handle.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), tie()));

  // --- seven rounds, linked to the scroll ---------------------------------------
  // Each phera takes about a third of a screen of scrolling. A card in the mandap says
  // which phera it is and what it means; a diya lights as each one is completed.
  const meanings = content.pheras || [];
  const card = el('div', 'panel phera-card', art, { 'aria-live': 'polite' });
  const cardNum = el('p', 'phera-num', card);
  const cardText = el('p', 'phera-text', card);
  const showCard = (num, text) => {
    if (cardNum.textContent === num) return;
    gsap
      .timeline()
      .to([cardNum, cardText], { autoAlpha: 0, y: -4, duration: 0.18, ease: 'power1.in' })
      .call(() => {
        cardNum.textContent = num;
        cardText.textContent = text;
      })
      .to([cardNum, cardText], { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out', stagger: 0.06 });
  };
  showCard(c.pheras_before, c.pheras_before_line);

  const C = { x: 50, y: 82.5, rx: 17, ry: 3.5 }; // the couple's path stays between the mandap pillars
  let lit = 0;
  let side = null;
  let complete = false;
  function setWalk(p) {
    const phi = p * ROUNDS * Math.PI * 2;
    const a = phi % (Math.PI * 2);
    const front = a <= Math.PI;
    const W = art.offsetWidth, H = art.offsetHeight;
    const x = C.x - C.rx * Math.cos(a), y = C.y + C.ry * Math.sin(a);
    const depth = (Math.sin(a) + 1) / 2; // 1 = nearest
    // a gentle rise and fall with each step, and the legs follow the distance walked
    const R = Math.sqrt(((C.rx * W) ** 2 + (C.ry * H) ** 2) / 2) / 100;
    const steps = (phi * R) / (W * 0.04);
    gsap.set(walker, { x: (x / 100) * W, y: (y / 100) * H - Math.abs(Math.sin(Math.PI * steps)) * H * 0.004, scale: 0.78 + 0.22 * depth, zIndex: front ? 6 : 4 });
    // walking right in front of the fire (two stepping frames), and back to
    // the left behind it (E4_pheras_back, the couple seen from the far side)
    side = front;
    if (!front && p < 1) {
      if (walker.current !== 2) walker.show(2);
    } else if (!reduced && p < 1) {
      const fr = Math.floor(steps) % 2;
      if (fr !== walker.current) walker.show(fr);
    }
    const done = Math.min(ROUNDS, Math.floor(p * ROUNDS + 0.001));
    while (lit < done) lightDiya(diyas[lit++]);
    if (p >= 0.999) {
      walker.show(0);
      showCard(c.pheras_done, c.pheras_done_line);
      if (!complete) {
        complete = true;
        petalsFrom(card, { count: 40, power: 1 });
        sound.play('chime');

      }
    } else if (tied) {
      const n = Math.min(ROUNDS - 1, Math.floor(p * ROUNDS));
      showCard(`Phera ${n + 1} of ${ROUNDS}`, meanings[n] || '');
    }
  }
  setWalk(0);
  const ROUND_SCROLL = 35; // % of the screen height scrolled per phera (about 3 screens in all)
  ScrollTrigger.create({
    trigger: art,
    start: () => (art.offsetHeight < innerHeight ? 'center center' : 'top top'),
    end: `+=${ROUND_SCROLL * ROUNDS + 35}%`,
    pin: true,
    anticipatePin: 1,
    scrub: reduced ? true : 1.2,
    onUpdate: (st) => {
      const lead = 0.04; // a short pause before the first phera
      if (!tied && st.progress > lead) tie(); // never stuck: the knot ties itself if skipped
      if (!tied) return;
      // the last stretch of the pin holds on the finished scene
      const p = gsap.utils.clamp(0, 1, (st.progress - lead) / ((ROUND_SCROLL * ROUNDS) / (ROUND_SCROLL * ROUNDS + 35)));
      setWalk(p);
    },
  });
}
