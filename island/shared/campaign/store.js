// The campaign save in browser storage, one writer at a time (WP-W1, W24). `load()` returns {campaign, status}:
// 'loaded', 'migrated' (built from the older saves, which are left in place for the standalone modules), 'new', or
// 'recovered' (the stored save was unreadable: its raw text is kept under `<key>-corrupt`, and the last good copy is loaded, or a fresh one).
// LoYa (W83): every save that went well, and every save that loaded, is also kept as `<key>-good`. The map asks check() before it loads and
// lets the player choose (loya/save-rescue.js): restore() or startOver(). The campaign's own write always goes first: when storage is full the
// copy is given up, never the save.
// Every save carries a revision. A tab writes only over the revision it loaded: if another tab saved in between, the
// write is refused, the store is `stale` and `onConflict` is called (the page tells the player to reload), so two
// tabs can never both settle a mission or overwrite each other's progress. `watch()` notices another tab's save as it
// happens. Pure apart from the storage given (and `addEventListener` for watch).
import {normalize, newCampaign, migrate, CAMPAIGN_KEY} from './state.js';
import {allyCount} from 'pp/loya/allies.js';
import {gearForSave} from 'pp/loya/gear.js';
import {makeRoom} from 'pp/loya/saves.js';

const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
/** The revision stored under `raw` (null for none or for an unreadable one, which a save writes over; 0 for a save from before revisions). */
function revOf(raw) {
  if (raw === null) return null;
  try {
    const o = JSON.parse(raw);
    return isObj(o) ? Number(o.rev) || 0 : null;
  } catch {
    return null;
  }
}
/** The campaign in `raw`, or null when it is damaged. A save without its world or its band is: normalize would quietly fill in a new one. */
function campaignIn(raw) {
  try {
    const o = JSON.parse(raw);
    return isObj(o?.world) && isObj(o.band) ? normalize(o) : null;
  } catch {
    return null;
  }
}

export function createStore(storage, {key = CAMPAIGN_KEY, now = () => Date.now(), onConflict = () => {}} = {}) {
  const read = k => {
    try {
      return storage?.getItem(k) ?? null;
    } catch {
      return null;
    }
  };
  const write = (k, v) => {
    try {
      if (!storage) return false;
      storage.setItem(k, v);
      return true;
    } catch {
      return false; // full or blocked storage: the campaign keeps running in memory
    }
  };
  const drop = k => {
    try {
      storage?.removeItem(k);
    } catch {}
  };
  const GOOD = key + '-good',
    CORRUPT = key + '-corrupt';
  const store = {
    key,
    /** True once another tab has saved over what this one loaded: this tab must reload before it writes. */
    stale: false,
    load(opts = {}) {
      const raw = read(key);
      if (raw !== null) {
        const campaign = campaignIn(raw);
        if (campaign) {
          if (read(GOOD) !== raw) write(GOOD, raw);
          return {campaign, status: 'loaded'};
        }
        write(CORRUPT, raw);
        return {campaign: campaignIn(read(GOOD)) || newCampaign({now: now(), ...opts}), status: 'recovered'};
      }
      // LoYa: never migrate Partisan's own saves (same origin on GitHub Pages); a new LoYa campaign starts fresh
      const squad = null,
        band = null;
      const campaign = migrate({squad, band}, {now: now(), ...opts});
      return {campaign, status: campaign.migratedFrom.length ? 'migrated' : 'new'};
    },
    /** Is the stored save damaged, and is there a good copy of it? {damaged, good: a campaign or null}. Writes nothing. */
    check() {
      const raw = read(key),
        damaged = raw !== null && !campaignIn(raw);
      return {damaged, good: damaged ? campaignIn(read(GOOD)) : null};
    },
    /** Put the last good copy back in the place of a damaged save, which is kept aside. */
    restore() {
      const raw = read(key),
        good = read(GOOD);
      if (!campaignIn(good)) return false;
      if (raw !== null) write(CORRUPT, raw);
      return write(key, good) || (drop(CORRUPT), write(key, good)); // storage full: the campaign comes first
    },
    /** Put a damaged save aside, so that the next load starts a new campaign. */
    startOver() {
      const raw = read(key);
      if (raw !== null) write(CORRUPT, raw);
      drop(key);
      drop(GOOD);
    },
    /** LoYa: put the campaign in `text` (a save, loya/saves.js) in the place of the one that is played. This page must reload then: its own
     * campaign is no longer the stored one, so it writes nothing more, and neither does another tab. */
    goBack(text) {
      const raw = read(key);
      if (!campaignIn(text)) return false;
      const next = JSON.stringify({...JSON.parse(text), rev: (revOf(raw) || 0) + 1});
      if (!write(key, next)) return false;
      write(GOOD, next);
      store.stale = true;
      return true;
    },
    /** Stamp the time and write, a revision on; false (and stale) if another tab saved since this one loaded. */
    save(campaign) {
      const stored = revOf(read(key));
      if (store.stale || (stored !== null && stored !== (campaign.rev || 0))) {
        if (!store.stale) {
          store.stale = true;
          onConflict();
        }
        return false;
      }
      campaign.saved = now();
      campaign.allies = allyCount(campaign); // LoYa: how many go in with you, for the game page's Quick raids
      campaign.gear = gearForSave(campaign); // LoYa (W100): and what each of them carries there
      campaign.rev = (campaign.rev || 0) + 1;
      const text = JSON.stringify(campaign);
      let ok = write(key, text);
      const good = ok ? null : read(GOOD);
      if (!ok) {
        drop(CORRUPT); // full: room for the campaign itself first
        ok = write(key, text);
        while (!ok && storage && makeRoom(storage, key)) ok = write(key, text); // LoYa: then the oldest copies the game made (loya/saves.js)
        ok ||= (good !== null && (drop(GOOD), write(key, text)));
        if (!ok && good !== null) write(GOOD, good); // it was not the room: the copy stays
      }
      if (!ok) campaign.rev--; // not written: the stored revision is still the old one
      else if (campaignIn(text)) write(GOOD, text);
      return ok;
    },
    /** Notice another tab's save as it happens (the storage event): this tab is stale at once. */
    watch(campaign) {
      if (typeof addEventListener !== 'function') return store;
      addEventListener('storage', e => {
        if (e.key !== key || store.stale || e.newValue === null) return;
        const rev = revOf(e.newValue);
        if (rev !== null && rev !== (campaign.rev || 0)) {
          store.stale = true;
          onConflict();
        }
      });
      return store;
    },
    clear() {
      drop(key);
      drop(GOOD);
    },
  };
  return store;
}
