// Kit between missions (TAC-C-11, WP-S10): from the band panel, a fighter's grid kit beside the band's armoury. Load
// loose rounds into empty magazines, hand a fuller magazine over, set a looted rifle aside. Ammunition carried home
// is all there is: what a fighter spent stays spent, so restock here before the next deployment. A fighter who has
// never deployed (legacy saves or recruits) receives a scarce Mosin starter kit. Saves on every change.
import {createCatalogue} from 'pp/shared/inventory/catalogue.js';
import {createKit} from 'pp/shared/inventory/kit.js';
import {add} from 'pp/shared/inventory/grid.js';
import {roundsCarried} from 'pp/shared/inventory/ammo.js';
import {inventoryFoley} from 'pp/shared/inventory/foley.js';
import {mountInventory} from 'pp/shared/inventory/grid-ui.js';
import {useMed} from 'pp/shared/inventory/meds.js';
import {newArmoury, logEvent} from 'pp/shared/campaign/state.js';
import {starterKit} from 'pp/shared/campaign/starter-kit.js';
import {gearSection} from 'pp/loya/gear.js';

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
let catalogue = null;
// a failed download is forgotten, so the next open tries again
const loadCatalogue = () =>
  (catalogue ||= fetch(new URL(import.meta.resolve('pp/convoy/data/inventory-items.json')))
    .then(r => r.json())
    .then(d => createCatalogue(d))
    .catch(e => {
      catalogue = null;
      throw e;
    }));

/** {campaign, save, names: {id: name}, onClose(fighterId)} -> {open(fighterId), close(), isOpen} */
export function createKitScreen({campaign, save, names = {}, onClose = () => {}}) {
  const box = el('div', 'kit-screen inv-overlay');
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-labelledby', 'kit-title');
  const title = el('h2', '', 'Kit');
  title.id = 'kit-title';
  const status = el('p', 'search-status');
  status.setAttribute('role', 'status');
  const close = el('button', 'search-close', 'Close (Esc)');
  close.type = 'button';
  close.onclick = () => shut();
  const head = el('div', 'search-head'),
    raid = el('div', 'raid-gear'), // LoYa (W100): what they carry in a raid
    spare = el('div', 'raid-gear kit-spare'),
    root = el('div', 'inv');
  head.append(title, status, close);
  spare.append(el('h3', '', 'Kept at the camp'), el('p', '', 'Old kit and loose rounds, beside the band’s armoury. A rifle you move into the Primary slot here is the one they carry in a raid. Medicine used here shortens a wound.'));
  box.append(head, raid, spare, root);
  document.body.append(box);
  let isOpen = false,
    current = null;

  async function open(id) {
    let cat;
    try {
      cat = await loadCatalogue();
    } catch {
      document.querySelector('.band-panel .note')?.replaceChildren('The kit list could not be loaded. Check the connection and try again.');
      return;
    }
    const f = campaign.band.fighters[id];
    if (!f) return;
    // ids made here never meet a mission's (those start m<seed>-) or an earlier visit's
    const factory = createKit(cat, {prefix: `k${campaign.settled.length}-${Date.now() % 1e6}-`});
    if (!f.kit) {
      f.kit = starterKit(`${campaign.id}-${id}`);
    }
    campaign.armoury ||= newArmoury();
    const inbox = campaign.armoury.inbox || [];
    campaign.armoury.inbox = inbox.filter(item => !add(cat, campaign.armoury, item)); // set-aside kit finds a place
    save();
    const name = names[id] || id;
    const count = () => {
      if (!f.kit.primary || String(f.kit.primary.uid).startsWith('starter-')) return ''; // LoYa: the raid gun is above, the first day's Mosin is only a spare
      const cal = cat.def(f.kit.primary.slug).calibre;
      return `${roundsCarried(cat, f.kit, cal)} rounds for the ${cat.def(f.kit.primary.slug).short}`;
    };
    title.textContent = `${name}'s kit`;
    status.textContent = count();
    const drawRaid = () =>
      raid.replaceChildren(
        gearSection({
          c: campaign,
          id,
          name,
          onChange: why => {
            save();
            status.textContent = why;
          },
        }),
      );
    drawRaid();
    mountInventory(root, {
      cat,
      panels: [
        {title: 'Old kit', kit: f.kit},
        {title: 'Armoury', container: campaign.armoury},
      ],
      make: (slug, n) => factory.make(slug, n),
      // medicine shortens a wound: two points of healing an hour off the time to heal
      onUse: item => {
        const r = useMed(cat, item, f.wounded ? f.healIn * 2 : 0);
        f.healIn = Math.max(0, f.healIn - r.healed / 2);
        if (f.wounded && !f.healIn) {
          f.wounded = false;
          logEvent(campaign, {kind: 'healed', fighters: [id]});
        }
        return r.healed ? `${r.why} ${f.wounded ? `${Math.ceil(f.healIn)} h to heal.` : `${name} is fit.`}` : r.why;
      },
      onChange: why => {
        save();
        drawRaid(); // a rifle swapped here is the one they carry
        status.textContent = [why, count() && `${count()}.`].filter(Boolean).join(' ');
      },
    });
    box.hidden = false;
    isOpen = true;
    current = id;
    root.querySelector('.inv-item')?.focus();
  }
  function shut() {
    if (!isOpen) return;
    isOpen = false;
    inventoryFoley('close');
    box.hidden = true;
    save();
    onClose(current);
  }
  return {
    open,
    close: shut,
    get isOpen() {
      return isOpen;
    },
  };
}
