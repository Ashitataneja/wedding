// Which events this guest sees, from ?g=<group> and guests.json.
import content from '../../content.json';
import guests from '../../guests.json';

// Placeholders: any value still starting with "TODO" (and a map link that still
// points at "TODO") is blanked here, so a guest never sees it. Every section
// leaves out a line, row or button whose text is empty.
(function scrub(o) {
  for (const k in o) {
    const v = o[k];
    if (typeof v === 'string') {
      if (/^\s*TODO/i.test(v) || (k === 'map' && /TODO/.test(v))) o[k] = '';
    } else if (v && typeof v === 'object') scrub(v);
  }
})(content);

const TZ_OFFSET = '+05:30'; // all times in content.json are India time (Asia/Kolkata)

export function eventStart(ev) {
  return new Date(`${ev.date}T${ev.time || '00:00'}:00${TZ_OFFSET}`);
}
export function eventEnd(ev) {
  return new Date(`${ev.date}T${ev.endTime || ev.time || '23:59'}:00${TZ_OFFSET}`);
}

export function guestGroup() {
  let g = null;
  try {
    g = new URLSearchParams(location.search).get('g');
  } catch (e) {}
  return g && Object.prototype.hasOwnProperty.call(guests, g) ? g : null;
}

/** The guest's events, in date order. No or unknown ?g means every event. */
export function guestEvents() {
  const g = guestGroup();
  const allowed = g ? new Set(guests[g]) : null;
  return content.events
    .filter((e) => !allowed || allowed.has(e.id))
    .sort((a, b) => eventStart(a) - eventStart(b));
}

/** First of the guest's events that has not started yet (null when all are past). */
export function nextEvent(now = new Date()) {
  return guestEvents().find((e) => eventStart(e) > now) || null;
}

export function formatDate(ev) {
  return eventStart(ev).toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata',
  });
}
export function formatTime(ev) {
  return eventStart(ev).toLocaleTimeString('en-IN', {
    hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata',
  });
}

export { content };
