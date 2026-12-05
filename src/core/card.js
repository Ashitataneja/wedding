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
    `DESCRIPTION:${esc(`Dress code: ${ev.dress}. ${hashtag}`)}`,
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
    details: `Dress code: ${ev.dress}`,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export function detailsCard(parent, ev, { theme = '' } = {}) {
  const card = el('div', `card ${theme}`, parent, { role: 'group', 'aria-label': `${ev.name} details` });
  el('h3', 'card-title', card, { text: ev.name });
  const dl = el('dl', 'card-list', card);
  const row = (k, v) => {
    if (!v) return;
    el('dt', '', dl, { text: k });
    el('dd', '', dl, { text: v });
  };
  row('When', `${longDate(ev)}, ${time(eventStart(ev))}`);
  row('Where', ev.venue);
  row('', ev.address);
  row('Wear', ev.dress);
  const acts = el('div', 'card-actions', card);
  el('a', 'btn', acts, { href: ev.map, target: '_blank', rel: 'noopener', text: 'Get directions' });
  const cal = el('a', 'btn btn-alt', acts, {
    href: 'data:text/calendar;charset=utf-8,' + encodeURIComponent(icsFor(ev)),
    download: `${ev.id}-parampra.ics`,
    text: 'Add to calendar',
  });
  cal.setAttribute('aria-label', `Add ${ev.name} to your calendar`);
  el('a', 'card-small', card, { href: googleLink(ev), target: '_blank', rel: 'noopener', text: 'or add to Google Calendar' });
  return card;
}
