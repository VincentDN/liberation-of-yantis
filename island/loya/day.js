// LoYa: the day at the camp by the fire (GREATEST.md W73). The island has no weather of its own: every meeting rolls one. So the camp has the
// rain or fog of the band's last fight for the rest of that day, and otherwise the day's own roll, with the same odds. Pure.
import {weatherOf} from 'pp/shared/campaign/contacts.js';

const LASTS = 12; // campaign hours the weather of a fight lasts

/** 'clear' | 'fog' | 'rain', the same every time you look on one day. */
export function dayWeather(c) {
  const {day, hour} = c.world.clock,
    last = c.log.filter(e => e.kind === 'result' && e.weather).at(-1);
  if (last && (day - last.day) * 24 + hour - last.hour < LASTS) return last.weather;
  const h = Math.imul(c.seed ^ Math.imul(day, 2654435761), 2246822519); // stirred, or one day in four would be wet like clockwork
  return weatherOf((h ^ (h >>> 13)) >>> 0);
}
