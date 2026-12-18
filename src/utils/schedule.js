import { formatTime } from './date';

/**
 * A doctor's week as the app edits it: 7 days indexed by day_of_week
 * (0 = Sunday … 6 = Saturday), each { shifts: [{ start, end }], breaks: [...] }.
 * Times are 'HH:MM' (24-hour).
 */

/** Display order, Monday first. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Latest time the API accepts (its pattern stops at 23:59; pickers use 15-minute steps). */
export const LAST_TIME = '23:45';

export const emptyWeek = () => Array.from({ length: 7 }, () => ({ shifts: [], breaks: [] }));

/** '09:00:00' → '09:00'. */
const hhmm = t => String(t || '').slice(0, 5);

export const toMinutes = t => {
  const [h, m] = hhmm(t).split(':').map(Number);
  return h * 60 + m;
};

export const fromMinutes = mins => {
  const m = Math.max(0, Math.min(mins, toMinutes(LAST_TIME)));
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

const byStart = (a, b) => toMinutes(a.start) - toMinutes(b.start);

/** GET /doctors/:id/availability rows → week. */
export function scheduleFromApi(rows) {
  const week = emptyWeek();
  (Array.isArray(rows) ? rows : []).forEach(r => {
    const day = week[Number(r.day_of_week)];
    if (!day) return;
    const window = { start: hhmm(r.start_time), end: hhmm(r.end_time) };
    (r.is_available === false ? day.breaks : day.shifts).push(window);
  });
  week.forEach(day => {
    day.shifts.sort(byStart);
    day.breaks.sort(byStart);
  });
  return week;
}

/** Week → body rows for PUT /doctors/:id/availability. Breaks set elsewhere are kept. */
export function scheduleToApi(week) {
  const rows = [];
  week.forEach((day, dayOfWeek) => {
    (day?.shifts || []).forEach(s =>
      rows.push({ day_of_week: dayOfWeek, start_time: s.start, end_time: s.end, is_available: true }),
    );
    (day?.breaks || []).forEach(b =>
      rows.push({ day_of_week: dayOfWeek, start_time: b.start, end_time: b.end, is_available: false }),
    );
  });
  return rows;
}

/** Same rules as the server: start before end, no overlapping shifts. Returns a message or null. */
export function validateDay(day) {
  const shifts = [...(day?.shifts || [])].sort(byStart);
  for (const s of shifts) {
    if (!s.start || !s.end) return 'Pick a start and end time for every shift';
    if (toMinutes(s.start) >= toMinutes(s.end)) {
      return `${formatTime(s.start)} – ${formatTime(s.end)}: end must be after start`;
    }
  }
  for (let i = 1; i < shifts.length; i += 1) {
    if (toMinutes(shifts[i].start) < toMinutes(shifts[i - 1].end)) {
      return `${formatTime(shifts[i].start)} – ${formatTime(shifts[i].end)} overlaps ${formatTime(
        shifts[i - 1].start,
      )} – ${formatTime(shifts[i - 1].end)}`;
    }
  }
  return null;
}

/** Picker options from 00:00 to 23:45. */
export function timeOptions(step = 15) {
  const options = [];
  for (let m = 0; m <= toMinutes(LAST_TIME); m += step) {
    const value = fromMinutes(m);
    options.push({ label: formatTime(value), value });
  }
  return options;
}

/** A sensible next shift: 1 h after the last one ends, 3 h long; 09:00–17:00 on an empty day. */
export function nextShift(day) {
  const shifts = [...(day?.shifts || [])].sort(byStart);
  if (!shifts.length) return { start: '09:00', end: '17:00' };
  const start = toMinutes(shifts[shifts.length - 1].end) + 60;
  return { start: fromMinutes(start), end: fromMinutes(start + 180) };
}

/** '9:00 AM – 1:00 PM, 4:00 PM – 8:00 PM', or '' for a day off. */
export function summarizeDay(day) {
  return [...(day?.shifts || [])]
    .sort(byStart)
    .map(s => `${formatTime(s.start)} – ${formatTime(s.end)}`)
    .join(', ');
}

export const isWorkingDay = day => (day?.shifts || []).length > 0;
