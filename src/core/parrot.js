// The parrot guide. It lives in the page column (not in a section) so it can fly
// between sections. Positions are in column pixels and mark the parrot's feet.
import { frames, has, el } from './assets.js';
import { gsap, reduced } from './motion.js';

const FLY = ['S00_parrot_fly_up', 'S00_parrot_fly_down'].filter(has);
const NAMES = [...FLY, 'S00_parrot_sit', 'S00_parrot_look'];
const FEET_Y = 0.93; // feet sit this far down the parrot image

export function createParrot(column) {
  const root = el('div', 'parrot', column, { 'aria-hidden': 'true' });
  const flip = el('div', 'parrot-flip', root);
  const f = frames(flip, NAMES, { l: 0, t: 0, w: 100 });
  f.style.cssText = 'position:relative;left:0;top:0;width:100%;height:auto;aspect-ratio:216/400';
  // the flying frames are wider than the sitting bird: shown at their own
  // proportions, spread around the sitting bird's body, never stretched
  FLY.forEach((_, i) => f.children[i].classList.add('fly-frame'));
  const sitI = NAMES.indexOf('S00_parrot_sit');
  const lookI = NAMES.indexOf('S00_parrot_look');
  let pos = null;
  let flapTimer = null;
  let lookTimer = null;
  let flight = null;
  let queue = Promise.resolve();

  const size = () => ({ w: root.offsetWidth, h: root.offsetHeight });
  const put = (x, y) => {
    const { w, h } = size();
    gsap.set(root, { x: x - w / 2, y: y - h * FEET_Y });
    pos = { x, y };
  };
  const face = (dir) => gsap.set(flip, { scaleX: dir < 0 ? -1 : 1 });

  function startFlap() {
    clearTimeout(lookTimer);
    if (FLY.length === 2) {
      let i = 0;
      f.show(0);
      flapTimer = setInterval(() => f.show((i = 1 - i)), 120);
    } else {
      // No flying frames in Figma yet: keep the sitting parrot and bob it.
      f.show(sitI);
      flapTimer = gsap.to(f, { rotation: -8, y: -4, duration: 0.12, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    }
  }
  function stopFlap() {
    if (typeof flapTimer === 'number') clearInterval(flapTimer);
    else if (flapTimer) flapTimer.kill();
    flapTimer = null;
    gsap.set(f, { rotation: 0, y: 0 });
    f.show(sitI);
  }

  function viewTop() {
    return window.scrollY - (column.getBoundingClientRect().top + window.scrollY);
  }

  function flyTo(x, y, { look = true } = {}) {
    return new Promise((resolve) => {
      if (flight) flight.kill();
      root.style.visibility = 'visible';
      if (!pos || reduced) {
        put(x, y);
        gsap.fromTo(root, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 });
        land(look);
        return resolve();
      }
      // If the parrot is off screen, let it enter from the nearest screen edge.
      const vt = viewTop();
      if (pos.y < vt - 40 || pos.y > vt + innerHeight + 40) put(x < column.offsetWidth / 2 ? -40 : column.offsetWidth + 40, vt + 30);
      const sx = pos.x, sy = pos.y;
      const dist = Math.hypot(x - sx, y - sy);
      const cx = (sx + x) / 2, cy = Math.min(sy, y) - Math.min(140, dist * 0.35);
      face(x - sx);
      startFlap();
      const p = { t: 0 };
      flight = gsap.to(p, {
        t: 1,
        duration: gsap.utils.clamp(0.8, 2.2, dist / 500),
        ease: 'sine.inOut',
        onUpdate() {
          const t = p.t, u = 1 - t;
          put(u * u * sx + 2 * u * t * cx + t * t * x, u * u * sy + 2 * u * t * cy + t * t * y);
        },
        onComplete() {
          stopFlap();
          land(look);
          resolve();
        },
      });
    });
  }

  function land(look) {
    f.show(sitI);
    gsap.fromTo(f, { y: -6 }, { y: 0, duration: 0.25, ease: 'bounce.out' });
    if (look) lookTimer = setTimeout(() => f.show(lookI), 700);
  }

  function flyAway() {
    if (!pos) return Promise.resolve();
    const vt = viewTop();
    const x = pos.x > column.offsetWidth / 2 ? column.offsetWidth + 60 : -60;
    return flyTo(x, vt - 80, { look: false }).then(() => (root.style.visibility = 'hidden'));
  }

  /** Column-pixel point at a fraction (fx, fy) of an element's box. */
  function pointOf(target, fx = 0.5, fy = 0) {
    const r = target.getBoundingClientRect();
    const c = column.getBoundingClientRect();
    return { x: r.left - c.left + r.width * fx, y: r.top - c.top + r.height * fy };
  }

  function perchOn(target, fx, fy) {
    const p = pointOf(target, fx, fy);
    root.style.visibility = 'visible';
    put(p.x, p.y);
    f.show(sitI);
  }

  /** When `target` comes into view, fly over and sit beside it (once). */
  function guide(target, fx = 1.05, fy = 0.1) {
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        queue = queue.then(() => {
          const p = pointOf(target, fx, fy);
          return flyTo(Math.min(p.x, column.offsetWidth * 0.9), p.y);
        });
      },
      { threshold: 0.6 }
    );
    io.observe(target);
  }

  // keep the perched parrot attached when the column is resized
  let anchor = null;
  const perchTrack = (target, fx, fy) => {
    anchor = { target, fx, fy };
    perchOn(target, fx, fy);
  };
  window.addEventListener('resize', () => {
    if (anchor && !flapTimer) perchOn(anchor.target, anchor.fx, anchor.fy);
  });

  return { root, flyTo, flyAway, pointOf, perchOn: perchTrack, guide, release: () => (anchor = null) };
}
