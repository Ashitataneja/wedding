// Event details card: date, time, venue, dress code, directions and calendar.
import { el } from './assets.js';
import { eventStart, eventEnd, content } from './guest.js';

const longDate = (ev) =>
  eventStart(ev).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
const time = (d) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
const utc = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const esc = (s) => String(s || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');

export function icsFor(ev) {
  const { bride, groom, hashtag } = content.couple;
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ParamPra//Invite//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${ev.id}-${ev.date}@parampra`,
    `DTSTAMP:${utc(new Date())}`,
    `DTSTART:${utc(eventStart(ev))}`,
    `DTEND:${utc(eventEnd(ev))}`,
    `SUMMARY:${esc(`${ev.name} · ${bride} & ${groom}`)}`,
    `LOCATION:${esc([ev.venue, ev.address].filter(Boolean).join(', '))}`,
    `DESCRIPTION:${esc([ev.dress && `Dress code: ${ev.dress}.`, hashtag].filter(Boolean).join(' '))}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
}

function googleLink(ev) {
  const { bride, groom } = content.couple;
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${ev.name} · ${bride} & ${groom}`,
    dates: `${utc(eventStart(ev))}/${utc(eventEnd(ev))}`,
    location: [ev.venue, ev.address].filter(Boolean).join(', '),
    details: ev.dress ? `Dress code: ${ev.dress}` : '',
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

const shortDate = (ev) =>
  eventStart(ev).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
const apple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);

/**
 * A compact cream ticket with scalloped edges, laid over the bottom of the
 * event's scene. Line 1: name, date and time. Line 2: venue and two small
 * buttons. Line 3: dress code. Empty values (placeholders) are left out.
 */
export function detailsCard(parent, ev, { theme = '' } = {}) {
  const wrap = el('div', `ticket-wrap ${theme}`, parent);
  const card = el('div', 'ticket', wrap, { role: 'group', 'aria-label': `${ev.name} details` });
  const l1 = el('p', 'ticket-l1', card);
  el('span', 'ticket-name', l1, { text: ev.name });
  el('span', 'ticket-when', l1, { text: `${shortDate(ev)} · ${time(eventStart(ev))}`, title: longDate(ev) });

  const l2 = el('div', 'ticket-l2', card);
  // the venue name on its one line; the address goes to Directions and the calendar
  const where = ev.venue || ev.address;
  if (where) el('span', 'ticket-venue', l2, { text: where, title: [ev.venue, ev.address].filter(Boolean).join(', ') });
  const acts = el('span', 'ticket-actions', l2);
  if (ev.map) el('a', 'tbtn', acts, { href: ev.map, target: '_blank', rel: 'noopener', text: 'Directions' });
  // Apple devices open the calendar file; everyone else gets Google Calendar
  const cal = apple
    ? el('a', 'tbtn tbtn-alt', acts, { href: 'data:text/calendar;charset=utf-8,' + encodeURIComponent(icsFor(ev)), download: `${ev.id}-parampra.ics`, text: 'Add to calendar' })
    : el('a', 'tbtn tbtn-alt', acts, { href: googleLink(ev), target: '_blank', rel: 'noopener', text: 'Add to calendar' });
  cal.setAttribute('aria-label', `Add ${ev.name} to your calendar`);

  if (ev.dress) el('p', 'ticket-l3', card, { text: `Dress code: ${ev.dress}` });
  card.wrap = wrap;
  return card;
}
