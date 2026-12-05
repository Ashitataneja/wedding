// Image helpers. Every layer is placed in % of its section's 2:3 artwork box
// (left, top, width), so it scales with the column. Height comes from the
// image's own aspect ratio, so space is reserved before the image loads.
import sizes from '../asset-sizes.json';
import { gsap } from 'gsap';

const BASE = import.meta.env.BASE_URL;
export const has = (name) => name in sizes;
export const src = (name) => `${BASE}img/${name}.webp`;
// height / width of an image
export const ratio = (name) => (sizes[name] ? sizes[name][1] / sizes[name][0] : 1);
// height of an image, in % of a 2:3 section, when it is w% of the section wide
export const hPct = (name, w) => (w * ratio(name)) / 1.5;

// Sections after the intro load their images just before they scroll in.
let lazyDefault = false;
export const setLazyDefault = (v) => (lazyDefault = v);

export function el(tag, cls, parent, attrs = {}) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'text') e.textContent = v;
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v);
  }
  if (parent) parent.appendChild(e);
  return e;
}

function imgOrPlaceholder(name, alt, lazy) {
  if (!has(name)) {
    // Missing artwork: a labelled grey box, never invented art.
    const ph = el('div', 'ph', null, { role: 'img', 'aria-label': alt || `Missing image ${name}` });
    el('span', '', ph, { text: name });
    return ph;
  }
  const img = el('img', 'art-img', null, { alt: alt || '', draggable: 'false', decoding: 'async' });
  if (lazy) img.dataset.src = src(name);
  else img.src = src(name);
  return img;
}

function setBox(node, name, { l = 0, t = 0, w = 100, h: hh, z, cx, cy }) {
  const h = hh ?? hPct(name, w);
  if (cx !== undefined) l = cx - w / 2;
  if (cy !== undefined) t = cy - h / 2;
  Object.assign(node.style, { left: l + '%', top: t + '%', width: w + '%', height: h + '%' });
  if (z !== undefined) node.style.zIndex = z;
  return { l, t, w, h };
}

/** One positioned image (or labelled placeholder). Pass cx/cy instead of l/t to centre it. */
export function layer(parent, name, opts = {}) {
  const tag = opts.button ? 'button' : 'div';
  const wrap = el(tag, 'layer ' + (opts.cls || ''), parent);
  if (opts.button) {
    wrap.type = 'button';
    wrap.setAttribute('aria-label', opts.label || name);
  }
  wrap.dataset.layer = name;
  wrap.box = setBox(wrap, name, opts);
  wrap.appendChild(imgOrPlaceholder(name, opts.button ? '' : opts.alt, opts.lazy ?? lazyDefault));
  return wrap;
}

/**
 * Several images stacked in one box (frame swaps). frames.show(i) switches
 * instantly; all frames are loaded up front so swaps never flash.
 */
export function frames(parent, names, opts = {}) {
  const tag = opts.button ? 'button' : 'div';
  const wrap = el(tag, 'layer frames ' + (opts.cls || ''), parent);
  if (opts.button) {
    wrap.type = 'button';
    wrap.setAttribute('aria-label', opts.label || names[0]);
  }
  wrap.dataset.layer = names[0];
  wrap.box = setBox(wrap, names[0], opts);
  const kids = names.map((n, i) => {
    const k = imgOrPlaceholder(n, i === 0 && !opts.button ? opts.alt : '', opts.lazy ?? lazyDefault);
    k.classList.add('frame');
    if (i) k.classList.add('off');
    wrap.appendChild(k);
    return k;
  });
  wrap.current = 0;
  wrap.show = (i) => {
    kids.forEach((k, j) => {
      k.classList.toggle('off', j !== i);
      k.style.opacity = '';
    });
    wrap.current = i;
  };
  // soft swap: the new frame fades in on top of the old one, and the old one
  // only fades once it is mostly covered, so the picture never turns see-through
  wrap.fade = (i, d = 0.2) => {
    wrap.current = i;
    kids.forEach((k, j) => {
      if (j === i) {
        k.classList.remove('off');
        k.style.zIndex = 2;
        gsap.fromTo(k, { opacity: 0 }, { opacity: 1, duration: d, ease: 'power1.out', overwrite: true, onComplete: () => (k.style.zIndex = '') });
      } else if (!k.classList.contains('off')) {
        k.style.zIndex = 1;
        gsap.to(k, { opacity: 0, duration: d * 0.5, delay: d * 0.5, ease: 'power1.in', overwrite: true, onComplete: () => { k.classList.add('off'); k.style.opacity = ''; k.style.zIndex = ''; } });
      }
    });
  };
  wrap.showName = (n) => wrap.show(Math.max(0, names.indexOf(n)));
  return wrap;
}

/** Load the data-src images inside a section (used for one-section-ahead preloading). */
export function loadImages(root) {
  root.querySelectorAll('img[data-src]').forEach((img) => {
    img.src = img.dataset.src;
    img.removeAttribute('data-src');
  });
}

export function preload(names) {
  return Promise.all(
    names.filter(has).map(
      (n) =>
        new Promise((res) => {
          const i = new Image();
          i.onload = i.onerror = res;
          i.src = src(n);
        })
    )
  );
}
