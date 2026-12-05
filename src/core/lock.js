// Page scroll lock for the gated intro (box and scroll). Uses overflow:hidden
// plus event blocking, which also holds inside WhatsApp / Instagram webviews.
const keys = new Set(['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End']);
const stop = (e) => {
  if (e.target.closest && e.target.closest('[data-allow-touch]')) return;
  e.preventDefault();
};
const stopKeys = (e) => {
  if (keys.has(e.key) && !(e.target.closest && e.target.closest('button, a, input'))) e.preventDefault();
};

export function lockScroll() {
  document.documentElement.classList.add('locked');
  window.addEventListener('wheel', stop, { passive: false });
  window.addEventListener('touchmove', stop, { passive: false });
  window.addEventListener('keydown', stopKeys);
}

export function unlockScroll() {
  document.documentElement.classList.remove('locked');
  window.removeEventListener('wheel', stop);
  window.removeEventListener('touchmove', stop);
  window.removeEventListener('keydown', stopKeys);
}
