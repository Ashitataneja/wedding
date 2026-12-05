import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { Draggable } from 'gsap/Draggable';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, Draggable);

export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export { gsap, ScrollTrigger, Draggable };

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const rand = (a, b) => a + Math.random() * (b - a);

/** Text-line fade used everywhere; becomes a plain fade under reduced motion. */
export function fadeUp(targets, opts = {}) {
  return gsap.fromTo(
    targets,
    { autoAlpha: 0, y: reduced ? 0 : 10 },
    { autoAlpha: 1, y: 0, duration: reduced ? 0.3 : 0.5, stagger: opts.stagger ?? 0.12, delay: opts.delay || 0, ease: 'power2.out' }
  );
}
