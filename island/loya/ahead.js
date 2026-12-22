// LoYa (W96): while the player reads the map, the files of their first raid come down, so the raid's loading screen has little left to fetch.
// build.py writes the list into the page (AHEAD: the game's script, soldiers, guns, voices, the first raid's ground), most needed first. The
// game's service worker keeps them (assets/pwa/sw.js), or else the browser's own cache. One file at a time, at low priority, never on a
// connection set to save data, and it stops with the page. A file that fails is simply fetched by the raid, as before.
const wait = ms => new Promise(r => setTimeout(r, ms));
export const AHEAD = {state: 'waiting', kept: 0, fetched: 0, failed: 0};

/** Fetches what is not kept yet, one after the other. Returns AHEAD. */
export async function fetchAhead(list) {
  AHEAD.state = 'running';
  for (const url of list) {
    try {
      const here = new URL(url, document.baseURI).href;
      if (globalThis.caches && (await caches.match(here))) {
        AHEAD.kept++;
        continue;
      }
      const res = await fetch(here, {priority: 'low'});
      if (!res.ok) throw new Error(String(res.status));
      await res.arrayBuffer(); // read to its end, or the browser keeps nothing
      AHEAD.fetched++;
    } catch {
      AHEAD.failed++;
    }
  }
  AHEAD.state = 'done';
  return AHEAD;
}

/** Called once the map stands: a few seconds later the first file starts. */
export async function mountAhead(delay = 4000) {
  let list = [];
  try {
    list = JSON.parse(document.querySelector('meta[name="efc-ahead"]')?.content || '[]');
  } catch {
    /* no list, nothing to do */
  }
  if (!list.length || navigator.connection?.saveData) {
    AHEAD.state = 'off';
    return AHEAD;
  }
  await wait(delay);
  return fetchAhead(list);
}
