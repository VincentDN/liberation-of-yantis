// LoYa: the camp you walk through between raids (GREATEST.md W16): the way there from the map. The place itself is on the game page
// (src/efc/98i-efc-loya-home.js), which only reads the save; the hours of the campaign stand still meanwhile, and its M key comes back here.
import {SETTLEMENTS} from 'pp/map/island.js';
import {campOf} from 'pp/shared/campaign/defence.js';
import {provisions} from 'pp/shared/campaign/territory.js';
import {campName} from './camp.js';
import {dayWeather} from './day.js';
import {leaveFor} from './leave.js';
import {campWar} from './war-talk.js';

export const CAMP_WAR_KEY = 'loya-camp-war'; // what they talk about by the fire (src/efc/98p2-efc-loya-camp-talk.js)

/** The address of the camp, with its name for the loading screen, or null while the band has none. */
export function campHref(c) {
  const camp = campOf(c, SETTLEMENTS);
  if (!camp) return null;
  const name = campName(camp);
  const w = dayWeather(c);
  return `index.html#camp=${encodeURIComponent(name[0].toUpperCase() + name.slice(1))}&at=${camp.id}${w === 'clear' ? '' : `&wx=${w}`}`;
}

/** "Walk the camp" in the menu's plain style (theme.css .loya-loadout), or null while the band has none. `save`: the durable save, first. */
export function campButton(el, c, save) {
  if (!campHref(c)) return null;
  const go = () => {
    const href = campHref(c);
    for (const s of SETTLEMENTS) provisions(c, s); // this week's meals, counted before the save: the bread on the camp's table (98l)
    if (!href || save() === false) return;
    try {
      localStorage.setItem(CAMP_WAR_KEY, JSON.stringify(campWar(c)));
    } catch {} // storage full: they talk about other things
    leaveFor(href);
  };
  return el('button', {class: 'loya-loadout loya-walk-camp', title: 'Sit by the fire with your people, or take your guns from the rack. No time passes on the map.', onclick: go}, 'Walk the camp');
}
