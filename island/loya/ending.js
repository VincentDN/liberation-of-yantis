// LoYa (GREATEST.md W24): the ending. One moment, "Yantis is free": yantisIsFree(campaign). Who decides that the war is won calls it (today
// loya/victory.js, when the capital turns); nothing else starts an ending, and it plays once per campaign, however often it is called.
// The order: the banner's song falls silent and the screen goes dark. If anybody died for good, their names come up one by one, first to last
// (band.fallen, loya/fallen.js), to the anthem with its singer missing. Silence. Then the last group shot (loya/endscreen.js) with the anthem's
// last refrain at full voice, where the dead keep their places, empty. When the refrain ends, nothing plays. A band that lost nobody goes
// from the dark straight to the picture. Enter, Space or Escape goes on; it can be looked at again from Rebel band (endingSection).
// Saved as campaign.ending = {day, hour, seen}: a page closed halfway plays it again at the next visit. island.html#end shows it at any time.
import {rememberFocus} from 'pp/shared/modal.js';
import {NAMES} from 'pp/convoy/roster.js';
import {byId, trueName} from 'pp/map/island.js';
import {cityVolunteers} from './allies.js';
import {cleanFallen} from './fallen.js';
import {groupShot, SHOT_PLACES} from './endscreen.js';
import {FOUNDERS, lookBase, savedLooks} from './rebel-looks.js';

const VOLUME = 0.7; // the victory song's (loya/victory.js)
/** Seconds. The names take `name` each, less when there are many: the singer is missing for the anthem's first 50 s only. */
const TIME = {banner: 6, dark: 2.6, name: 2.8, names: 36, last: 4, silence: 1.6, title: 4.5, labels: 6.5, menu: 8};

const wait = s => new Promise(r => setTimeout(r, s * 1000));
const node = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

// ---------- who is in the picture ----------
/**
 * Everybody who has a place in the last picture, in the order the places are given out: the Lead rebel and the founders, then all who joined,
 * living and dead together by the day they came, then who came from the freed places for Yantov, as far as there is room. The living always
 * have a place. [{id, name, base, look, dead, gun}]
 */
export function peopleOf(c, looks = {}) {
  const F = c.band.fighters,
    fallen = cleanFallen(c.band.fallen),
    alive = id => ({id, name: id === 'player' ? '' : F[id].name || NAMES[id] || id, base: lookBase(id), look: looks[id] || F[id].cosmetics || null, dead: false, joined: F[id].joined ?? 1}),
    gone = f => ({id: f.id, name: f.name, base: null, look: null, dead: true, gun: !!f.gun, joined: f.joined ?? Infinity});
  const was = [...Object.keys(F).map(alive), ...fallen.map(gone)],
    first = FOUNDERS.map(id => was.find(p => p.id === id)).filter(Boolean);
  let later = was.filter(p => !FOUNDERS.includes(p.id)).sort((a, b) => a.joined - b.joined);
  for (let over = first.length + later.length - SHOT_PLACES; over > 0; over--) later.splice(later.findLastIndex(p => p.dead), 1);
  const guests = cityVolunteers(c)
    .slice(0, SHOT_PLACES - first.length - later.length)
    .map(v => ({id: v.id, name: v.name, base: lookBase(v.id), look: looks[v.id] || null, dead: false}));
  return [...first, ...later, ...guests];
}
/** "Vrisi · day 6", as it stands on the hideout's beam. */
const nameLine = f => `${f.home && byId(f.home) ? `${trueName(f.home)} · ` : ''}day ${f.day}`;

/** Who is named, in order: everybody; past forty, the volunteers of a large battle stand together by the place they came from. */
function roll(fallen) {
  if (fallen.length <= 40) return fallen.map(f => [f.name, nameLine(f)]);
  const by = new Map(),
    out = [];
  for (const f of fallen) {
    if (f.how !== 'battle') {
      out.push([f.name, nameLine(f)]);
      continue;
    }
    const k = `${f.day}|${f.home}`;
    if (!by.has(k)) by.set(k, [`0 from ${trueName(f.home)}`, `day ${f.day}`]), out.push(by.get(k));
    by.get(k)[0] = by.get(k)[0].replace(/^\d+/, n => +n + 1);
  }
  return out;
}

// ---------- the song ----------
/** A track of the game's music folder; build.py writes the addresses into the page. */
function song(id) {
  const all = document.querySelector('meta[name="efc-music"]')?.content;
  const audio = new Audio((all && JSON.parse(all)[id]) || `assets/music/${id}.ogg`);
  audio.preload = 'auto';
  audio.volume = VOLUME;
  dispatchEvent(new CustomEvent('loya-song', {detail: audio})); // the island's music (music.js) makes room for it
  let live = true;
  const again = () => live && audio.play().catch(() => {}); // a page nobody has touched yet may not play: it starts on the first click or key
  const off = () => ['pointerdown', 'keydown'].forEach(e => removeEventListener(e, again, true));
  audio.addEventListener('playing', off);
  return {
    id,
    play: () => audio.play().catch(() => live && ['pointerdown', 'keydown'].forEach(e => addEventListener(e, again, true))),
    /** Fades out over s seconds and stops for good. */
    hush(s = 2) {
      if (!live) return;
      live = false;
      off();
      fade(audio, s);
    },
  };
}
/** Any playing sound down to nothing over s seconds. */
export function fade(audio, s) {
  const v = audio.volume,
    t0 = performance.now();
  const id = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / (s * 1000));
    audio.volume = v * (1 - k) ** 2;
    if (k >= 1) clearInterval(id), audio.pause();
  }, 40);
}

// ---------- the ending ----------
let open = null;
/** Is it on? The map stands still behind it (map/map-runtime.js). */
export const endingOpen = () => !!open;

/**
 * Plays it over the map. c: the campaign; names: false goes straight to the picture; onSeen: the picture was reached; onClose: back on the map.
 */
export function showEnding(c, {names = true, onSeen = () => {}, onClose = () => {}} = {}) {
  if (open) return open;
  const restore = rememberFocus(() => document.querySelector('#stage'));
  const root = node('section', 'loya-end');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Yantis is free');
  root.tabIndex = -1;
  document.body.append(root);
  const fallen = cleanFallen(c.band.fallen),
    people = peopleOf(c, savedLooks());
  let shot = null,
    music = null,
    closed = false,
    skip = () => {},
    ro = null;
  const skipped = new Promise(r => (skip = r)),
    pause = s => Promise.race([wait(s), skipped]);
  const play = id => (music?.hush(1), (music = song(id)), music.play(), (root.dataset.song = id));

  const picture = node('div', 'loya-end-shot'),
    copy = node('div', 'loya-end-copy'),
    labels = node('div', 'loya-end-labels');
  const title = node('h2', '', 'Yantis is free');
  title.id = 'loya-end-title';
  const text = node('div', 'loya-end-text');
  text.append(
    title,
    ...(fallen.length ? [] : [node('p', '', 'Everybody came home.')]),
    node('p', '', 'Thank you for playing Liberation of Yantis.'),
    node('p', 'loya-end-support', 'Made by Vincent \'Kaiser Cat\' De Nil. Built on Escape From Claudov and Partisan Project.'),
  );
  const nav = node('nav'),
    back = node('button', 'loya-end-map', 'Back to the island'),
    menu = node('a', 'loya-end-menu', 'Main menu');
  back.type = 'button';
  menu.href = 'index.html';
  nav.append(back, menu);
  copy.append(text, nav);
  // the names under the feet, as under an old photograph; the dead have theirs under nobody
  const place = () => {
    const at = shot.spots().filter(s => s.person.name);
    labels.replaceChildren(
      ...at.map(({person, x, y}) => {
        const l = node('span', person.dead ? 'gone' : '', person.name);
        l.style.left = `${x}px`;
        l.style.top = `${y}px`;
        return l;
      }),
    );
    // two names over each other: the one further back steps down a line
    const boxes = [];
    for (const l of [...labels.children].sort((a, b) => parseFloat(b.style.top) - parseFloat(a.style.top))) {
      const w = l.offsetWidth + 6,
        h = l.offsetHeight,
        x = parseFloat(l.style.left) - w / 2;
      let y = parseFloat(l.style.top);
      for (let tries = 0; tries < 6 && boxes.some(b => x < b.x + b.w && x + w > b.x && y < b.y + h && y + h > b.y); tries++) y += h * 0.55;
      l.style.top = `${y}px`;
      boxes.push({x, y, w});
    }
  };
  const loading = groupShot(picture, people).then(s => (shot = s));
  loading.catch(() => {}); // (no WebGL: the words still come, over the dark)

  const close = () => {
    if (closed) return;
    closed = true;
    skip();
    music?.hush(1.5);
    ro?.disconnect();
    shot?.dispose();
    loading.then(s => s.dispose(), () => {});
    root.remove();
    open = null;
    restore();
    onClose();
  };
  back.onclick = close;
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape') root.dataset.at === 'shot' ? close() : skip();
    else if (root.dataset.at !== 'shot' && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(), skip();
  });

  const run = async () => {
    root.dataset.at = 'dark';
    root.append(picture, labels, copy);
    root.focus();
    await pause(TIME.dark);
    if (names && fallen.length && !closed) {
      root.dataset.at = 'names';
      const said = roll(fallen),
        each = Math.min(TIME.name, TIME.names / said.length),
        list = node('ul', 'loya-end-names'),
        on = node('button', 'loya-end-skip', 'Skip');
      list.style.setProperty('--cols', said.length > 24 ? 4 : said.length > 12 ? 3 : said.length > 5 ? 2 : 1);
      on.type = 'button';
      on.onclick = skip;
      root.append(list, on);
      for (const [name, line] of said) {
        const li = node('li');
        li.append(node('b', '', name), node('span', '', line));
        list.append(li);
      }
      play('radio-yantis-missing');
      let going = true;
      skipped.then(() => (going = false));
      await pause(1.5);
      for (const li of list.children) if (going) li.classList.add('on'), await pause(each);
      if (going) {
        root.append(node('p', 'loya-end-remember', 'Yantis remembers.'));
        await pause(TIME.last);
      }
      music.hush(1.8);
      root.dataset.at = 'silence';
      await wait(TIME.silence + 0.8);
      for (const e of root.querySelectorAll('.loya-end-names, .loya-end-skip, .loya-end-remember')) e.remove();
    }
    await loading.catch(() => {});
    if (closed) return;
    root.dataset.at = 'shot';
    root.focus();
    play('intro-anthem-swell');
    onSeen();
    shot?.start();
    picture.classList.add('on');
    await wait(TIME.title);
    text.classList.add('on');
    await wait(TIME.labels - TIME.title);
    if (shot && !closed) {
      place();
      labels.classList.add('on');
      ro = new ResizeObserver(place);
      ro.observe(root);
    }
    await wait(TIME.menu - TIME.labels);
    if (closed) return;
    nav.classList.add('on');
    back.focus();
    root.dataset.ready = '1';
  };
  run();
  open = {close, root};
  return open;
}

/**
 * Yantis is free: the campaign is won. Marks it in the save (the caller saves the campaign, as after any change) and plays the ending once the
 * banner of the last free place has been read. hush(seconds): fades the song that is playing. Returns false when it has been called before.
 */
export function yantisIsFree(c, {save = () => {}, hush = () => {}} = {}) {
  if (c.ending) return false;
  c.ending = {day: c.world.clock.day, hour: c.world.clock.hour, seen: false};
  setTimeout(() => {
    hush(TIME.dark);
    showEnding(c, {onSeen: () => seen(c, save)});
  }, TIME.banner * 1000);
  return true;
}
const seen = (c, save) => {
  if (!c.ending || c.ending.seen) return;
  c.ending.seen = true;
  save();
};
/** An ending the page was closed on before its picture: it plays when the island is up again. */
export function resumeEnding(c, {save = () => {}} = {}) {
  if (!c.ending || c.ending.seen) return false;
  setTimeout(() => showEnding(c, {onSeen: () => seen(c, save)}), 1500);
  return true;
}
/** The band panel's way back to it, once Yantis is free. */
export const endingSection = (el, c) =>
  c.ending ? [el('button', {id: 'see-ending', type: 'button', class: 'loya-loadout', onclick: () => showEnding(c)}, 'The last group shot')] : [];
