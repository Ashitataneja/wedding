// S04 Our story: four stamps land on the envelope as you scroll, joined by a dotted line.
import { layer, el, src } from '../src/core/assets.js';
import { gsap, ScrollTrigger, reduced, rand } from '../src/core/motion.js';
import { content } from '../src/core/guest.js';

const SPOTS = [
  [30.5, 48.5, -4],
  [69.5, 48.5, 3],
  [30.5, 66.5, 2.5],
  [69.5, 66.5, -3],
];

export function initS04({ art, parrot }) {
  const c = content.copy;
  layer(art, 'S04_bg', { l: 0, t: 0, w: 100, alt: '' });
  el('h2', 'heading outlined s04-title', art, { text: c.story_title });
  el('p', 'note outlined s04-hint', art, { text: c.story_hint });

  // dotted line, drawn through a mask so the dots appear to be "written"
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 150');
  svg.setAttribute('class', 'trail');
  svg.setAttribute('aria-hidden', 'true');
  const P = SPOTS.map(([x, y]) => [x, y * 1.5]);
  const d = `M${P[0]} C40,58 60,58 ${P[1]} S35,85 ${P[2]} S60,108 ${P[3]}`.replace(/(\d),(\d)/g, '$1 $2');
  svg.innerHTML = `<defs><mask id="trailMask" maskUnits="userSpaceOnUse"><path d="${d}" fill="none" stroke="#fff" stroke-width="3" class="trail-reveal"/></mask></defs>
    <path d="${d}" fill="none" stroke="#1E1450" stroke-width="0.9" stroke-linecap="round" stroke-dasharray="0.01 2.4" mask="url(#trailMask)"/>`;
  art.appendChild(svg);
  const reveal = svg.querySelector('.trail-reveal');
  const len = reveal.getTotalLength();
  gsap.set(reveal, { strokeDasharray: len, strokeDashoffset: len });

  const stamps = SPOTS.map(([cx, cy, rot], i) => {
    const story = content.story[i] || { caption: '' };
    const b = el('button', 'layer stamp-flip tappable', art, { type: 'button', 'aria-label': `Story ${i + 1}: ${story.caption}. Tap to flip`, 'aria-pressed': 'false' });
    const w = 21, h = (w * 1.25) / 1.5;
    Object.assign(b.style, { left: cx - w / 2 + '%', top: cy - h / 2 + '%', width: w + '%', height: h + '%' });
    const inner = el('div', 'flip-inner', b);
    const front = el('div', 'face front', inner);
    el('img', '', front, { 'data-src': src(`S04_stamp_${i + 1}`), alt: '', draggable: 'false' });
    const back = el('div', 'face back', inner);
    el('img', '', back, { 'data-src': src('S04_stamp_back'), alt: '', draggable: 'false' });
    el('p', 'caption', back, { text: story.caption });
    const mark = el('img', 'stamp-mark', b, { 'data-src': src('S03_postmark'), alt: '' });
    gsap.set(b, { rotation: rot, autoAlpha: 0 });
    gsap.set(mark, { autoAlpha: 0 });
    let flipped = false;
    b.addEventListener('click', () => {
      flipped = !flipped;
      b.setAttribute('aria-pressed', String(flipped));
      if (reduced) return gsap.set(inner, { rotationY: flipped ? 180 : 0 });
      gsap
        .timeline()
        .to(b, { scale: 1.12, zIndex: 20, duration: 0.25, ease: 'power2.out' })
        .to(inner, { rotationY: flipped ? 180 : 0, duration: 0.7, ease: 'power2.inOut' }, 0)
        .to(b, { scale: 1, duration: 0.35, ease: 'power2.in' }, 0.45);
    });
    return { b, mark, rot };
  });

  // stamps land one by one as the guest scrolls; the line follows
  const landed = [false, false, false, false];
  function land(i) {
    if (landed[i]) return;
    landed[i] = true;
    const { b, mark, rot } = stamps[i];
    if (reduced) {
      gsap.to([b, mark], { autoAlpha: 1, duration: 0.3 });
      return;
    }
    const H = art.offsetHeight;
    const dx = rand(-0.06, 0.06) * art.offsetWidth;
    gsap
      .timeline()
      // paper drifts down, slides a touch as it lands, settles
      .fromTo(b, { autoAlpha: 0, y: -H * 0.18, x: dx, rotation: rot + rand(-25, 25), scale: 1.1 }, { autoAlpha: 1, y: 0, x: dx * 0.15, rotation: rot - 2, scale: 1, duration: 0.8, ease: 'power2.in' })
      .to(b, { x: 0, rotation: rot, duration: 0.45, ease: 'power3.out' })
      .fromTo(mark, { autoAlpha: 0, scale: 1.8 }, { autoAlpha: 0.85, scale: 1, duration: 0.15, ease: 'power4.in' }, '-=0.15')
      .to(b, { y: 2, duration: 0.05, yoyo: true, repeat: 1 });
    const p = parrot.pointOf(b, 0.85, 0.02);
    parrot.flyTo(p.x, p.y, { look: i === 3 });
  }

  ScrollTrigger.create({
    trigger: art,
    start: 'top 55%',
    end: 'bottom 85%',
    scrub: reduced ? true : 0.8,
    onUpdate: (st) => {
      const p = st.progress;
      stamps.forEach((_, i) => p > i * 0.24 + 0.02 && land(i));
      gsap.set(reveal, { strokeDashoffset: len * (1 - gsap.utils.clamp(0, 1, (p - 0.04) / 0.76)) });
    },
  });
}
