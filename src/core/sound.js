// Sound is OFF by default. The speaker button turns it on; the choice is kept
// in localStorage. Nothing ever autoplays: sounds only play in reply to a tap.
import { Howl, Howler } from 'howler';
import { el } from './assets.js';

const KEY = 'parampra-sound';
const BASE = import.meta.env.BASE_URL;
const files = {
  chime: 'chime', petal: 'petal', dholak: 'dholak', trumpet: 'trumpet',
  elephant: 'elephant', sangeet: 'sangeet',
};
const howls = {};
let on = false;
try {
  on = localStorage.getItem(KEY) === 'on';
} catch (e) {}

function howl(name) {
  if (!howls[name]) {
    howls[name] = new Howl({
      src: [`${BASE}sound/${files[name]}.wav`],
      loop: name === 'sangeet',
      volume: name === 'sangeet' ? 0.6 : 0.8,
    });
  }
  return howls[name];
}

export const sound = {
  get on() {
    return on;
  },
  play(name, { rate = 1, volume } = {}) {
    if (!on || !files[name]) return null;
    const h = howl(name);
    const id = h.play();
    h.rate(rate, id);
    if (volume !== undefined) h.volume(volume, id);
    return id;
  },
  playing(name) {
    return !!howls[name] && howls[name].playing();
  },
  stop(name) {
    if (howls[name]) howls[name].stop();
  },
  listeners: new Set(),
};

export function mountSoundToggle(parent) {
  const b = el('button', 'sound-toggle', parent, { type: 'button' });
  const paint = () => {
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? 'Sound on. Tap to mute' : 'Sound off. Tap to turn on');
    b.innerHTML = on
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none"/></svg>';
  };
  b.addEventListener('click', () => {
    on = !on;
    try {
      localStorage.setItem(KEY, on ? 'on' : 'off');
    } catch (e) {}
    if (!on) Howler.stop();
    sound.listeners.forEach((f) => f(on));
    paint();
  });
  paint();
  return b;
}
