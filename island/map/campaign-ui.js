// The campaign on the map (?campaign): the loop's map half. Meeting an Invader party or marching on an Invader
// settlement opens the encounter panel (Attack or Leave); Attack deploys the fit fighters into the mission
// (convoy/?campaign&encounter, shared/campaign/encounter.js). Coming back, the map reports each result once, takes
// destroyed parties off the map and gives taken settlements to the Resistance. The campaign clock runs with the map
// clock and heals the wounded. The Party button opens the band: promotions paid with experience and stolen kit.
import {timeOf} from 'pp/shared/campaign/daylight.js'; // LoYa (W67)
import {mountCampaignShell} from './campaign-shell.js';
import {mountJournal} from './campaign-journal.js';
import {mountCampaignHud, organiseBand, kitRounds} from './campaign-hud.js';
import {
  fitFighters,
  sourceFor,
  encounterFor,
  missionName,
  settlementSource,
  readResults,
  isGone,
  ownerOf,
  islandFree,
  sourceInText,
  SOURCES,
  ACTIONS,
} from 'pp/shared/campaign/contacts.js';
import {response} from 'pp/shared/campaign/response.js';
import {sentTo} from 'pp/shared/campaign/hunt.js';
import {villageServices} from './village-services.js';
import {counterSource, counterTarget, provisions, waitingVolunteers, HOLD_RANGE} from 'pp/shared/campaign/territory.js';
import {beamSection, squadMin} from 'pp/loya/fallen.js';
import {SEASON} from 'pp/loya/people.js';
import {squadPicker} from './encounter-squad.js';
import {rest, safeHaven, operation} from 'pp/shared/campaign/operations.js';
import {deploy, undeploy} from 'pp/shared/campaign/encounter.js';
import {launch, openLoadout, opFor, takeReport, reportLine} from 'pp/loya/bridge.js';
import {perkSection, levelOf, perkPoints} from 'pp/loya/perks.js';
import {fewAlliesLine, alliesOf, allyCount, defendersLine, volunteersLine} from 'pp/loya/allies.js';
import {largeFight, largeLines} from 'pp/loya/large.js'; // LoYa (SC7)
import {freedSet, celebrate, endingAsked} from 'pp/loya/victory.js';
import {endingSection} from 'pp/loya/ending.js';
import {showDefeat} from 'pp/loya/defeat.js';
import {savesSection} from 'pp/loya/saves-panel.js';
import {held} from 'pp/loya/gear.js';
import {standardKinds, standardSection} from 'pp/loya/standard.js';
import {lookBefore, raidReport, reportNodes, showReport} from 'pp/loya/raid-report.js';
import {campFight, campMen, campStakes} from 'pp/loya/camp.js';
import {MINES_LINE, minesAhead} from 'pp/loya/minefields.js'; // LoYa (W110)
import {asScout, scoutNodes, scoutReport} from 'pp/loya/scout.js'; // LoYa (W21)
import {MOOD_WORDS, moodOf, moodSection, peopleLines} from 'pp/loya/moods.js';
import {campHuntStatus, campSite, moveCamp, HUNT} from 'pp/loya/camp-hunt.js';
import {CITY, districtById} from 'pp/loya/districts.js';
import {cityEncounter, cityState, cityLine, battleLine, districtFree} from 'pp/loya/yantov.js';
import {campButton} from 'pp/loya/walk-camp.js';
import {mountWorld} from './campaign-world.js';
import {wornLook} from 'pp/shared/campaign/looks.js';
import {TROOPS, GEAR} from 'pp/band/troops.js';
import {aOr, createCamp, NAMES} from 'pp/convoy/camp.js';
import {trueName, SETTLEMENTS, byId, syncNames} from './island.js';
import {groundAt} from 'pp/shared/campaign/nav.js';
import {createKitScreen} from './kit-screen.js';
import {rememberFocus, trapTab} from 'pp/shared/modal.js';
import {describeManifest, describeProvenance, provenance, recordIn, FIRST_CACHE} from 'pp/shared/campaign/cargo.js';
import {AMBUSHES} from 'pp/convoy/levels/columns.js';
import {campOf, rebuildingFor, CAMP_RANGE, FIRST_CAMP} from 'pp/shared/campaign/defence.js';
import {prepare, digIn, dugIn, withdrawWithRearguard, scatter, stancesFor, caughtBy} from 'pp/shared/campaign/stances.js';
import {lootReport} from 'pp/shared/campaign/loot-report.js';
import {resolveAuto} from 'pp/shared/campaign/auto-resolve.js';
import {autoChoice} from './encounter-auto.js';
import {sidesLine, actionRow} from './encounter-actions.js';

const CONTACT = 12, // map units: close enough to fight
  RAID = 22, // around a settlement's centre
  CLEAR = 34; // after Leave, a contact is ignored until the band is this far away
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
// LoYa: missions are Claudov raids on the game page (island/loya/bridge.js), not Partisan's convoy/ page

const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs))
    if (v === null || v === undefined || v === false) continue;
    else if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  e.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false));
  return e;
};

/** Replace a panel's content; empty parts (a null for "nothing to show") are left out instead of printed. */
const fill = (node, ...kids) => node.replaceChildren(...kids.flat().filter(k => k !== null && k !== undefined && k !== false && k !== ''));

export function mountCampaign({travel, parties, townLabels, setSpeed, getSpeed = () => 1, toast, rings = null, dressBand = null, showOwners = null}) {
  const campaign = travel.campaign;
  if (!campaign) return null;
  const save = () => travel.save();
  // LoYa: a held place goes by the occupier's name (YANTIS.md hook 5); `names` is refreshed with the map (refreshWorld)
  const placeNames = () => (syncNames(s => ownerOf(campaign, s)), Object.fromEntries(SETTLEMENTS.map(s => [s.id, s.name])));
  const names = placeNames();

  // ---------- what happened while we were away ----------
  const wasAt = {...campaign.world.party};
  const freedBefore = freedSet(campaign); // LoYa (S7)
  // LoYa: the enemies fought in the results read now (the band is back from a raid, still standing on them)
  const justFought = new Set(campaign.log.filter(e => ['result', 'scout'].includes(e.kind) && e.seq > campaign.world.seen).map(e => e.source));
  // the page opened twice after one raid (a reload): its result was read the first time, and no time has passed since
  const last = campaign.log.findLast(e => e.kind === 'result'),
    clock = campaign.world.clock;
  if (last && Math.abs((clock.day - last.day) * 24 + clock.hour - (last.hour || 0)) < 0.1) justFought.add(last.source);
  // and the place itself after a defence: lost, it is the occupier's again, and its own panel must not open at once either
  for (const id of [...justFought]) if (counterTarget(id)) justFought.add(counterTarget(id));
  const was = lookBefore(campaign); // LoYa (W33)
  const lines = readResults(campaign, names, {settlements: SETTLEMENTS});
  // LoYa (W33): what the raid changed, on a card that stays (loya/raid-report.js); before the save, the field log keeps it too
  const said = takeReport(),
    report = scoutReport(campaign, was, said) || raidReport(campaign, was, {lead: said?.quick ? null : said, line: lines.at(-1)});
  celebrate(campaign, freedBefore, save), endingAsked(campaign); // LoYa (S7): a liberated settlement gets the victory song and banner
  // an overrun camp moves the band to the settlement it fell back to (shared/campaign/defence.js, WP-W11)
  if (campaign.world.party && (campaign.world.party.x !== wasAt.x || campaign.world.party.z !== wasAt.z)) {
    Object.assign(travel.party, {x: campaign.world.party.x, z: campaign.world.party.z, route: null});
    travel.place();
  }
  // the world in motion and its news on the map (map/campaign-world.js, WP-W5, W6, W7)
  const {world, stepHunters, news} = mountWorld({campaign, travel, parties, toast, save, rings});
  stepHunters(0);
  save();
  // LoYa (W33): closed by the player, or once the band has marched off. The campaign waits while it is read: Play or a march starts it too
  const wasSpeed = clock.speed || 1;
  if (report) clock.speed = 0; // the map starts at this speed (map-runtime.js)
  let card = report && showReport(el, report, campButton(el, campaign, save), () => getSpeed() || setSpeed(wasSpeed));
  const cardAt = {x: travel.party.x, z: travel.party.z},
    closeCard = () => (card?.close(), (card = null));
  // LoYa: what the card does not say: quick raids (island/loya/bridge.js), and older results read at the same time
  const quickLine = reportLine(said?.quick ? said : said?.then),
    older = report ? lines.slice(0, -1) : lines;
  if (quickLine || older.length) toast([quickLine, ...older].filter(Boolean).join(' '), quickLine ? 10000 : 7000);
  /** LoYa (W15): a village that raised the flag by itself gets the song and the banner of a freed one. */
  function greetRisen(step) {
    const rose = (step.territory || []).filter(e => e.kind === 'rose').map(e => e.target);
    if (rose.length) celebrate(campaign, new Set([...freedSet(campaign)].filter(id => !rose.includes(id))));
  }
  function refreshWorld() {
    for (const p of parties.parties) if (p.id && isGone(campaign, p.id)) p.hide();
    Object.assign(names, placeNames());
    showOwners?.(s => (s.district ? (districtFree(campaign, s.district) ? 'resistance' : 'invader') : ownerOf(campaign, s))); // LoYa: flags, bells, cloth and the land's colour
    for (const l of townLabels) {
      l.el.querySelector('.tname').textContent = l.s.name;
      const owner = ownerOf(campaign, l.s),
        mood = l.s.kind === 'camp' ? '' : moodOf(campaign, l.s); // LoYa (W15)
      let said = l.el.querySelector('.tmood');
      if (!said) l.el.append((said = el('small', {class: 'tmood'})));
      said.textContent = mood && mood !== 'watching' ? MOOD_WORDS[mood] : '';
      l.el.classList.remove('invader', 'neutral', 'resistance');
      l.el.classList.add(owner);
      l.el.classList.toggle('burnt', !!campaign.world.burnt?.includes(l.s.id)); // an overrun camp (WP-W11)
      l.el
        .querySelector('.shield')
        .style.setProperty('--c', owner === 'resistance' ? '#0e6a5c' : owner === 'invader' ? '#b0473c' : '#c9a24a');
    }
  }
  refreshWorld();

  // ---------- the encounter panel ----------
  const panel = el('div', {class: 'encounter hud', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'enc-title', hidden: true});
  document.body.append(panel);
  trapTab();
  let backFromEncounter = () => {},
    backFromBand = () => {}; // put focus back where it was when a panel opened (shared/modal.js)
  let open = null, // {id, source, at: {x, z}}
    ignored = null,
    resumeSpeed = 1; // the contact the player chose to leave
  function showEncounter(c) {
    if (open) return;
    closeCard();
    resumeSpeed = getSpeed();
    open = c;
    travel.party.route = null;
    travel.drawRoute();
    setSpeed(0);
    const src = c.source,
      act = ACTIONS[src.patrol ? 'patrol' : src.kind],
      fit = Object.keys(campaign.band.fighters).filter(id => !campaign.band.fighters[id].wounded); // every fit fighter
    // where it happens sets the map and the conditions: the ground under the band, and whether its camp is near
    // the cave is Oros Camp's own defence; a camp the band fell back to is defended in the open (WP-W11)
    const camp = campOf(campaign, SETTLEMENTS);
    const e = encounterFor(campaign, c.id, src, {
      ground: groundAt(travel.nav, travel.party.x, travel.party.z),
      nearCamp: camp.id === FIRST_CAMP && Math.hypot(travel.party.x - camp.x, travel.party.z - camp.z) < CAMP_RANGE,
    });
    if (dugIn(campaign, c.id, !!src.target && near(travel.party, byId(src.target), HOLD_RANGE))) e.variant = {...e.variant, prepared: true}; // LoYa (W70)
    const atCamp = campFight(campaign, c.id, travel.party); // LoYa (W19): the hunters have found the camp
    const men = src.kind === 'hunters' && !e.variant.prepared ? campMen(src.strength, Math.min(fit.length, 1 + allyCount(campaign))) : src.strength; // LoYa (W37): as many as the raid can bring
    const v = e.variant,
      cond = [{dawn: 'at dawn', day: 'by day', dusk: 'at dusk', night: 'at night'}[timeOf(campaign.world.clock.hour)], v.weather === 'clear' ? '' : v.weather, v.ground === 'plain' ? '' : v.ground]
        .filter(Boolean)
        .join(', ');
    // who goes in (WP-W12, map/encounter-squad.js): six to nine of the fit fighters; the rest stay with the band
    // LoYa: the button says what the aim says ("Raid" for a place you mean to free misled)
    const verb = () => (e.variant.settlement?.intent === 'capture' ? (c.id === CITY ? 'Free the district' : 'Free the place') : act.verb);
    const auto = autoChoice({el, campaign, encounter: e, onResolve: () => autoFight(e)});
    const few = el('p', {class: 'enc-few', id: 'enc-few', role: 'status'}); // LoYa (W127): one ally is too few here
    // LoYa (SC7): one of the war's large battles: both numbers before you go in, and who comes. It follows the aim and the squad picked
    const large = el('div', {class: 'enc-large', id: 'enc-large', role: 'status'});
    const howMany = () => (men < src.strength ? `${men} of their ${src.strength} men` : `${men} ${men === 1 ? 'enemy' : 'enemies'}`);
    const sizeUp = () => {
      const lines = largeLines(campaign, e, alliesOf(campaign, e.fighters).length),
        is = lines.length > 0;
      fill(large, ...lines.map((t, i) => el('p', {}, i ? t : el('b', {}, t))));
      large.hidden = !is;
      for (const q of ['#enc-volunteers', '#enc-defenders', '#enc-few']) if (panel.querySelector(q)) panel.querySelector(q).hidden = is; // the ordinary raid's
      const n = panel.querySelector('#enc-men');
      if (n) n.textContent = is ? `${largeFight(campaign, e).men} enemies` : howMany();
    };
    const picker = squadPicker({
      el,
      campaign,
      names: NAMES,
      fit,
      first: fitFighters(campaign).slice(0, src.kind === 'roadblock' ? 3 : 9),
      min: squadMin(campaign, src.kind === 'roadblock'),
      max: src.kind === 'roadblock' ? 4 : 9,
      inRaid: ids => alliesOf(campaign, ids).map(a => a.id), // LoYa (W37)
      onPick: ids => {
        e.fighters = ids;
        few.textContent = e.variant.settlement ? fewAlliesLine(campaign, c.id, ids, fit.length, e.variant.settlement.risen) : '';
        auto.sync();
        sizeUp();
      },
    });
    fill(
      panel,
      el('h2', {id: 'enc-title', class: 'plate'}, src.name),
      el('p', {class: 'enc-mission'}, `${src.kind === 'counterattack' || src.patrol ? act.mission : atCamp ? 'Camp defence' : e.level === 'hilltop' ? 'Caught in the open' : src.kind === 'roadblock' ? act.mission : missionName(e.level)} · `, el('span', {id: 'enc-men'}, howMany()), ` · ${cond}`),
      large,
      el('p', {class: 'enc-response'}, `Occupation response: ${response(campaign).label} · tier ${e.variant.response.tier}`),
      atCamp ? el('p', {class: 'enc-camp'}, campStakes(campaign, atCamp)) : null,
      src.kind === 'counterattack' && v.prepared ? el('p', {class: 'enc-dug'}, 'The band has dug in: sandbags and mines on the ways in.') : null, // LoYa (W70)
      ...peopleLines(campaign, c.id, src.kind === 'hunters' ? travel.party : c.at).map(t => el('p', {class: 'enc-people'}, t)), // LoYa (W15)
      counterTarget(c.id) ? el('p', {class: 'enc-people', id: 'enc-defenders'}, defendersLine(campaign, counterTarget(c.id))) : null, // LoYa (W79): who of the place stands with you
      sidesLine(el, {campaign, fit, ground: e.ground}), // both sides and the ground (WP-W8)
      // a convoy's manifest: what a won ambush brings home, less what burns (shared/campaign/cargo.js, WP-W14)
      e.cargo ? el('p', {class: 'enc-cargo'}, `Cargo: ${describeManifest(e.cargo)}.`) : null,
      // how the ambush starts (WP-W9): the roadblock, or a road charge that costs a demolition charge from the stash
      e.variant?.convoy
        ? el(
            'fieldset',
            {class: 'enc-ambush'},
            el('legend', {}, 'Ambush start'),
            Object.entries(AMBUSHES).map(([id, a]) => {
              const short = Object.entries(a.spend || {}).some(([g, n]) => (campaign.stash[g] || 0) < n);
              return el(
                'label',
                {},
                el('input', {
                  type: 'radio',
                  name: 'ambush',
                  value: id,
                  checked: id === e.variant.ambush,
                  disabled: short,
                  onchange: () => {
                    e.variant.ambush = id;
                    e.spend = a.spend || {};
                  },
                }),
                el('b', {}, ` ${a.label}`),
                el(
                  'small',
                  {},
                  ` ${a.text}${a.spend ? ` Uses ${describeManifest(a.spend)} from the stash${short ? '; there is none' : ''}.` : ''}`,
                ),
              );
            }),
          )
        : null,
      e.variant.settlement
        ? el(
            'label',
            {},
            'Aim ',
            el(
              'select',
              {
                id: 'enc-intent',
                'aria-label': 'What the raid is for',
                onchange: event => {
                  e.variant.settlement.intent = event.target.value;
                  panel.querySelector('#enc-attack').textContent = verb();
                  sizeUp();
                },
              },
              // LoYa (W22): Yantov only once the rest of the island is free (loya/yantov.js)
              e.variant.settlement.intent === 'capture' ? el('option', {value: 'capture'}, c.id === CITY ? 'Free the district' : 'Free the place') : null,
              el('option', {value: 'raid'}, 'Take their supply cache and leave'),
            ),
          )
        : null,
      districtChoice(c, e), // LoYa (S56): which district of the capital
      minesLine(e),
      ...picker.nodes,
      few,
      auto.node,
      ...scoutNodes(el, campaign, {id: c.id, fit, onScout: () => attack(asScout(campaign, e))}), // LoYa (W21)
      // attack, prepare an ambush, withdraw leaving a rearguard, leave (map/encounter-actions.js, WP-W8)
      actionRow({
        el,
        kind: src.kind,
        patrol: !!src.patrol,
        caught: caughtBy(campaign, c.id),
        camp: !!atCamp,
        verb: verb(),
        canAttack: fit.length >= squadMin(campaign, src.kind === 'roadblock'),
        fit,
        names: NAMES,
        onAttack: () => attack(e),
        onPrepare: () => {
          prepare(campaign, e); // two hours pass: the clock, healing
          attack(e);
        },
        onRearguard: id => rearguard(c, id),
        onScatter: () => scatterBand(c),
        onLeave: leave,
      }),
    );
    picker.sync(panel);
    sizeUp();
    if (panel.hidden) backFromEncounter = rememberFocus();
    panel.hidden = false;
    panel.querySelector('.enc-actions button:not([disabled])')?.focus({preventScroll: true});
    panel.scrollTop = 0; // LoYa: who they are is read first, however long the list of the band
  }
  /** LoYa (W110): the Occupier has mined the ways in; asked of the very operation the game would get. With nobody fit to fight there is no operation. */
  const minesText = e => (e.fighters.length && minesAhead(opFor({...campaign, deployment: {...e, at: fightAt()}})) ? MINES_LINE : '');
  const minesLine = e => el('p', {class: 'enc-mines', id: 'enc-mines', role: 'status'}, minesText(e));
  /** LoYa (S56): an operation on the capital goes into one of its districts, each its own raid map; the held one nearest the band is offered first. */
  function districtChoice(c, e) {
    if (c.id !== CITY || !e.variant.settlement) return null;
    const s = e.variant.settlement,
      text = el('small', {id: 'enc-district-text'});
    const pick = id => {
      s.district = id;
      text.textContent = ` ${districtById(id).text}`;
      const mines = panel.querySelector('#enc-mines');
      if (mines) mines.textContent = minesText(e); // each district has its own ground
    };
    pick(cityEncounter(campaign, c.id, travel.party).district); // (the save's own party is where the last save left it)
    return el(
      'div',
      {class: 'enc-district'},
      el(
        'label',
        {},
        'District ',
        el(
          'select',
          {id: 'enc-district', 'aria-describedby': 'enc-district-text', onchange: event => pick(event.target.value)},
          cityState(campaign).held.map(d => el('option', {value: d.id, selected: d.id === s.district}, d.name)),
        ),
      ),
      text,
      el('p', {id: 'enc-city'}, cityLine(campaign)), // LoYa (W22): how much of the city is left, or why it cannot be freed yet
      el('p', {id: 'enc-volunteers'}, volunteersLine(campaign)), // LoYa (W23): who comes from the places you freed
    );
  }
  /** Resolve on a copy: a failed storage write leaves the original encounter available for a safe retry. */
  function autoFight(e) {
    const before = structuredClone(campaign),
      next = structuredClone(campaign);
    let lines, result, changed;
    try {
      const was = lookBefore(next); // LoYa (W33)
      ({result} = resolveAuto(next, {...e, at: open?.at || null}));
      lines = readResults(next, Object.fromEntries(SETTLEMENTS.map(s => [s.id, s.name])), {settlements: SETTLEMENTS});
      changed = raidReport(next, was, {line: lines.at(-1)});
    } catch (err) {
      toast(err.message);
      return;
    }
    Object.assign(campaign, next);
    if (!save()) {
      Object.assign(campaign, before);
      toast('Cannot resolve: campaign storage is unavailable. Free browser storage and try again.');
      return;
    }
    refreshWorld();
    if (celebrate(campaign, freedSet(before), save).length) save(); // LoYa (W24): freed without a raid is freed all the same
    renderCard();
    fill(
      panel,
      el('div', {class: 'enc-changed'}, reportNodes(el, changed, 'enc-title')), // LoYa (W33): what it changed, then the recovery in detail
      el('details', {class: 'enc-detail'}, el('summary', {}, 'Item by item'), lootReport(result)), // LoYa: the raid report's own length, the rest on request
      el('div', {class: 'enc-actions'}, el('button', {id: 'enc-report-close', onclick: closeEncounter}, 'Return to the map')),
    );
    panel.querySelector('#enc-report-close').focus({preventScroll: true});
    panel.scrollTop = 0; // LoYa (W33): what it changed is read first
    toast(lines.join(' '), 7000);
  }
  /** Hunters caught the band: one fighter holds them while the rest get away (shared/campaign/stances.js). */
  function rearguard(c, id) {
    const home = parties.parties.find(p => p.id === c.id)?.home || [c.at.x, c.at.z];
    try {
      withdrawWithRearguard(campaign, c.id, id, home);
    } catch (err) {
      toast(err.message);
      return;
    }
    stepHunters(0);
    save();
    toast(`${NAMES[id] || id} holds the rear while the band gets away. The ${sourceInText(c.id)} falls back to its post.`);
    closeEncounter();
  }
  /** LoYa: caught with nobody fit, the band gets away and leaves part of the stash behind (shared/campaign/stances.js). */
  function scatterBand(c) {
    const home = parties.parties.find(p => p.id === c.id)?.home || [c.at.x, c.at.z];
    let items;
    try {
      ({items} = scatter(campaign, c.id, home));
    } catch (err) {
      toast(err.message);
      return;
    }
    stepHunters(0);
    save();
    renderCard();
    toast(`The band scatters into the hills.${items ? ` ${items} item${items === 1 ? '' : 's'} of the stash stayed behind.` : ''} Reach a free or independent place and rest.`, 7000);
    closeEncounter();
  }
  function leave() {
    if (!open) return;
    if (!stancesFor(open.source.kind, {caught: caughtBy(campaign, open.id)}).leave) return; // caught: fight, or leave a rearguard
    closeEncounter();
  }
  /** Close the panel and let the world run on; this contact is ignored until the band has moved off. */
  function closeEncounter() {
    if (!open) return;
    ignored = open;
    open = null;
    panel.hidden = true;
    setSpeed(resumeSpeed);
    backFromEncounter();
  }
  function fightAt() {
    return open?.source?.kind === 'hunters' ? {x: travel.party.x, z: travel.party.z} : open?.at || null;
  }
  function attack(e) {
    if (save()) travel.keep('raid', e.variant?.scout ? `Before the walk into ${names[e.source] || 'town'}` : byId(e.source) ? `Before the raid on ${trueName(e.source)}` : counterTarget(e.source) ? `Before the defence of ${trueName(counterTarget(e.source))}` : `Before the fight with the ${sourceInText(e.source)}`);
    try {
      // where it happens (the aftermath is left there, WP-W13): hunters fight the band where they catch it, at the band
      // (so a fight at the camp is the camp's defence, WP-W11); everyone else where they stand
      deploy(campaign, {...e, at: fightAt()});
    } catch (err) {
      toast(`Cannot attack: ${err.message}`);
      return;
    }
    if (!save()) {
      // No navigation until the deployment is durable; retrying must not reserve kit a second time.
      undeploy(campaign);
      toast('Cannot launch: campaign storage is unavailable. Free browser storage and try again.');
      return;
    }
    if (!launch(campaign, save)) toast('Cannot launch: browser storage is unavailable.');
  }

  // ---------- contacts: enemy parties near the band, Invader settlements it marches into ----------
  const near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r;
  function contactAt(at) {
    for (const p of parties.parties) {
      const source = sourceFor(campaign, p.id) || counterSource(campaign, p.id);
      if (!p.id || !source || !p.root.visible || isGone(campaign, p.id)) continue;
      const pos = {x: p.root.position.x, z: p.root.position.z};
      if (near(at, pos, CONTACT) || (source.target && source.target === besieged())) return {id: p.id, source, at: pos};
    }
    for (const s of SETTLEMENTS)
      if (ownerOf(campaign, s) === 'invader' && near(at, s, RAID))
        return {id: s.id, source: settlementSource(s, campaign), at: {x: s.x, z: s.z}};
    return null;
  }

  // ---------- the clock: campaign time, healing ----------
  function clockText() {
    const k = campaign.world.clock,
      season = SEASONS[Math.floor((k.day - 1) / SEASON) % 4];
    return `${season} ${((k.day - 1) % 30) + 1}, Year ${6 + Math.floor((k.day - 1) / 120)} of the Occupation · ${String(Math.floor(k.hour)).padStart(2, '0')}:00`;
  }

  // ---------- the band: fighters, promotions, the stash ----------
  const bandPanel = el('div', {
    class: 'band-panel hud',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'band-title',
    hidden: true,
  });
  document.body.append(bandPanel);
  // closing a kit goes back to that fighter's button (the band panel may have been redrawn meanwhile)
  const kitScreen = createKitScreen({
    campaign,
    save,
    names: NAMES,
    onClose: id => {
      dress(); // a helmet or a vest put on shows on the map (WP-W17)
      (bandPanel.querySelector(`.kit-open[data-id="${id}"]`) || bandPanel.querySelector('.kit-open'))?.focus();
    },
  });
  /** The band figure on the map: its first three fighters as they look (class outfit and worn kit, WP-W17). */
  function dress() {
    dressBand?.(
      Object.entries(campaign.band.fighters)
        .slice(0, 3)
        .map(([id, f]) => ({id, cls: f.class, wear: wornLook(f.kit), look: f.cosmetics || null})),
    );
  }
  dress();
  // the camp's cards (convoy/camp.js) work on a squad: the campaign's fighters and stash seen as one
  const asSquad = () => ({
    classes: Object.fromEntries(Object.entries(campaign.band.fighters).map(([id, f]) => [id, f.class])),
    xp: Object.fromEntries(Object.entries(campaign.band.fighters).map(([id, f]) => [id, f.xp])),
    stash: campaign.stash,
    goods: campaign.goods,
    scrip: campaign.scrip,
    standard: standardKinds(campaign), // LoYa (W13)
  });
  const camp = createCamp({
    get: asSquad,
    set: (next, why) => {
      const stashWas = campaign.stash,
        had = held(campaign); // LoYa: a promotion may use up what somebody holds
      for (const [id, f] of Object.entries(campaign.band.fighters)) {
        if (next.classes[id] && next.classes[id] !== f.class) toast(`${NAMES[id] || id} is now ${aOr(TROOPS[next.classes[id]].label)}.`);
        f.class = next.classes[id] ?? f.class;
        f.xp = next.xp[id] ?? f.xp;
      }
      // what the trader sold the band is labelled as such (WP-W14)
      const bought = Object.fromEntries(
        Object.entries(next.stash)
          .map(([g, n]) => [g, n - (campaign.stash[g] || 0)])
          .filter(([, d]) => d > 0),
      );
      campaign.stash = next.stash;
      recordIn(campaign, bought, 'the trader');
      campaign.goods = next.goods;
      campaign.scrip = next.scrip;
      save();
      dress(); // a promotion changes the outfit (WP-W17)
      const has = held(campaign),
        gone = Object.entries(had).flatMap(([id, h]) => Object.values(h).filter(g => !Object.values(has[id] || {}).includes(g) && (campaign.stash[g] || 0) < (stashWas[g] || 0)).map(g => `${NAMES[id] || id} gave up the ${/^[A-Z0-9]{2}/.test(GEAR[g].label) ? GEAR[g].label : GEAR[g].label.toLowerCase()} for it.`));
      if (why) toast([why, ...gone].join(' '), gone.length ? 6500 : undefined);
      renderBand();
      renderCard();
      bandPanel.querySelector('.path.ready button, button')?.focus();
    },
  });
  /** LoYa: the freed place under siege that the band stands in, or null. */
  const besieged = () => Object.values(campaign.world.counterattacks || {}).find(a => a.state === 'besieging' && near(travel.party, byId(a.target), HOLD_RANGE))?.target || null;
  function renderBand() {
    campaign.world.party = {...travel.party};
    const occupation = response(campaign);
    const rebuilding = rebuildingFor(campaign);
    const haven = safeHaven(campaign, SETTLEMENTS, travel.party);
    const food = haven && haven.kind !== 'camp' ? provisions(campaign, haven).food : 0;
    const waiting = waitingVolunteers(campaign);
    const hurt = Object.entries(campaign.band.fighters).filter(([, f]) => f.wounded);
    const gear = Object.entries(campaign.stash).filter(([g]) => GEAR[g]);
    fill(
      bandPanel,
      el('h2', {id: 'band-title', class: 'plate'}, 'Rebel band'),
      el('p', {}, operation(campaign).text),
      battleLine(campaign) ? el('p', {id: 'battle-for-yantov'}, battleLine(campaign)) : null, // LoYa (W22)
      el(
        'p',
        {id: 'campaign-response'},
        islandFree(campaign) ? 'No place on the island is the Occupier\'s any more.' : `Occupation response: ${occupation.label} (tier ${occupation.tier}). Strength ${occupation.score}: ${occupation.fighters} from fighters + ${occupation.seats * 12} from places you freed. ${occupation.next ? `Next tier at ${occupation.next}.` : 'Highest tier.'} Heat ${Math.round(campaign.world.heat)} decides how many hunters come.`,
      ),
      operation(campaign).complete
        ? el(
            'p',
            {class: 'note'},
            'Foothold secured. Your band has broken the local supply route and freed Ghoravi. Continue the campaign with your survivors and equipment.',
          )
        : null,
      el(
        'p',
        {class: 'note'},
        'Promote a fighter with the experience their class asks and the kit the new class carries; the kit comes out of the stash.',
      ),
      // LoYa: Partisan's separate band screen (band/) is not ported; perks follow the squad cards
      hurt.length
        ? el('p', {class: 'hurt'}, hurt.map(([id, f]) => `${NAMES[id] || id} is wounded (${Math.ceil(f.healIn)} h)`).join(' · '))
        : null,
      (() => {
        const cards = camp.squadCards({});
        for (const card of cards.querySelectorAll('.squad-card[data-squad]')) {
          const who = NAMES[card.dataset.squad] || card.dataset.squad;
          for (const b of card.querySelectorAll('button[data-promote]')) b.setAttribute('aria-label', `${who}: ${b.textContent.trim()}`);
        }
        return cards;
      })(),
      // LoYa: perks (slow-mo ranked, 2 points a rank)
      perkSection({el, campaign, names: NAMES, save, refresh: () => (renderBand(), renderCard()), toast, loadout: id => openLoadout(campaign, id)}),
      ...beamSection(el, campaign), // LoYa (W14): those who died for good
      ...moodSection(el, campaign), // LoYa (W15): how the towns feel
      ...endingSection(el, campaign), // LoYa (W24)
      ...campSection(),
      el('h3', {}, 'Recovery and resupply'),
      el(
        'p',
        {class: 'note'},
        safeHaven(campaign, SETTLEMENTS, travel.party)
          ? 'Safe haven: rest here. Every free or independent place trades, and the free ones have volunteers.'
          : 'Reach a free or independent place to rest and trade.',
      ),
      besieged() ? el('p', {class: 'hurt', id: 'rest-siege'}, `${trueName(besieged())} is under siege. The column waits while you are here. Close this panel to fight it, or rest first and fight after.`) : null, // LoYa
      // LoYa (W17): which free places have people waiting to join
      waiting.length
        ? el('p', {id: 'volunteers-waiting'}, `Volunteers waiting this week: ${waiting.map(p => `${p.name} ${p.recruits}`).join(' · ')}. Go there to welcome them.`)
        : null,
      food
        ? el(
            'p',
            {class: 'territory-food'},
            `Recovery supplies: ${food} meals this week. Each 12 hours of rest uses one meal for six extra hours of wound recovery.`,
          )
        : null,
      ...[12, 24, 48].map(hours =>
        el(
          'button',
          {
            disabled: !safeHaven(campaign, SETTLEMENTS, travel.party),
            onclick: () => {
              try {
                campaign.world.party = {x: travel.party.x, z: travel.party.z};
                // the world runs on meanwhile (WP-W5): hunters close in, convoys come and go
                let told = ''; // LoYa: what the occupier did meanwhile
                rest(campaign, SETTLEMENTS, hours, h => {
                  const r = world.skip(h);
                  told = news(r);
                  refreshWorld();
                  greetRisen(r);
                  stepHunters(0);
                  if (ignored && sentTo(campaign, ignored.id)) ignored = null; // LoYa (W31): they came for the camp: resting beside them does not make them go
                  return r.healed;
                });
                save();
                renderBand();
                renderCard();
                toast([`Rested ${hours} hours.`, told].filter(Boolean).join(' '), told ? 7000 : undefined);
                if (besieged() && Object.values(campaign.band.fighters).some(f => !f.wounded)) toggleBand(false), (ignored = null); // LoYa: the column is at the gates, and the band is up again: they meet

              } catch (err) {
                toast(err.message);
              }
            },
          },
          `Rest ${hours} h`,
        ),
      ),
      // a camp the band fell back to is rebuilding for three days: no trade, no kit changes (TAC-K-03, WP-W11)
      rebuilding
        ? el(
            'p',
            {class: 'note rebuilding'},
            `The new camp at ${campOf(campaign, SETTLEMENTS).name} is rebuilding: ${Math.ceil(rebuilding)} h left. No trade or kit changes until then.`,
          )
        : null,
      villageServices({
        el,
        campaign,
        settlement: haven,
        save,
        refresh: () => {
          renderBand();
          renderCard();
          bandPanel.querySelector('#village-recruit:not([disabled]), #village-services input')?.focus();
        },
        toast,
      }),
      el('h3', {}, 'Kit: magazines and rounds'),
      el(
        'div',
        {class: 'kit-buttons'},
        Object.keys(campaign.band.fighters).map(id =>
          el(
            'button',
            {class: 'kit-open', 'data-id': id, disabled: !!rebuilding, onclick: () => kitScreen.open(id)},
            `${NAMES[id] || id}'s kit`,
          ),
        ),
      ),
      // LoYa: guns are modded on Claudov's workbench, on the game page (the AK-47 with its parts)
      el('h3', {}, 'Guns: the workbench'),
      el('div', {class: 'kit-buttons'}, el('a', {class: 'gun-open', href: 'index.html#workbench'}, 'Open the workbench')),
      el('h3', {}, `Stash · ${gear.reduce((a, [, n]) => a + n, 0)} ${gear.reduce((a, [, n]) => a + n, 0) === 1 ? 'item' : 'items'}`),
      el(
        'ul',
        {class: 'stash-list'},
        // each with where it came from (WP-W14)
        gear.map(([g, n]) =>
          el(
            'li',
            {},
            `${GEAR[g].label}${n > 1 ? ` × ${n}` : ''}`,
            el('small', {class: 'from'}, describeProvenance(provenance(campaign, g).filter(p => p.from !== FIRST_CACHE))),
          ),
        ),
      ),
      ...standardSection({el, c: campaign, save, refresh: () => (renderBand(), bandPanel.querySelector('#standard-carry [aria-pressed="true"]')?.focus()), toast}), // LoYa (W13)
      ...savesSection({el, c: campaign, travel, save, refresh: () => renderBand(), toast}), // LoYa: saves to go back to
      el('div', {class: 'enc-actions'}, el('button', {onclick: () => toggleBand(false)}, 'Close')),
    );
    organiseBand(bandPanel, campaign);
  }
  /** LoYa (W31): where the camp is, how close the Occupier is to it, and moving it to the place the band is at (loya/camp-hunt.js). */
  function campSection() {
    const at = campOf(campaign, SETTLEMENTS),
      hunt = campHuntStatus(campaign),
      site = campSite(campaign);
    const move = () => {
      const before = structuredClone(campaign.world);
      try {
        moveCamp(campaign);
        if (!save()) throw new Error('Campaign storage is unavailable. The camp stays where it is.');
      } catch (err) {
        campaign.world.camp = before.camp;
        campaign.world.campHunt = before.campHunt;
        toast(err.message);
        return;
      }
      refreshWorld();
      renderBand();
      toast(`The camp is at ${trueName(site.id)} now. It is ready in ${HUNT.moveHours} hours.`);
      bandPanel.querySelector('#camp-title')?.focus({preventScroll: true});
    };
    return [
      el('h3', {id: 'camp-title', tabindex: '-1'}, `The camp · ${trueName(at.id)}`),
      campaign.world.campsLost ? el('p', {id: 'camp-last', class: 'hurt'}, 'You have lost one camp. If this one falls too, the war is lost.') : null,
      el('p', {id: 'camp-hunt', class: hunt.level > 2 ? 'hurt' : ''}, `${hunt.text} ${hunt.advice}`.trim()),
      site
        ? el('p', {class: 'note'}, `Nothing is lost by moving. The new camp needs ${HUNT.moveHours} hours: no trade, volunteers or kit changes until then.${site.faction === 'resistance' ? '' : ` If the Occupier takes ${trueName(site.id)}, the camp falls with it.`}`)
        : rebuildingFor(campaign)
          ? null
          : el('p', {class: 'note'}, 'To move the camp, take the band to another free or independent place.'),
      site ? el('button', {id: 'camp-move', onclick: move}, `Move the camp to ${trueName(site.id)}`) : null,
    ];
  }
  function toggleBand(on = bandPanel.hidden) {
    if (on && bandPanel.hidden) backFromBand = rememberFocus(() => partyButton);
    const was = !bandPanel.hidden;
    bandPanel.hidden = !on;
    if (!on && was) backFromBand();
    if (on) {
      renderBand();
      setSpeed(0);
      bandPanel.querySelector('button:not([disabled]), a[href]')?.focus({preventScroll: true});
      bandPanel.scrollTop = 0;
    }
  }
  // Escape closes whichever panel is open (focus may have left it: a promotion redraws the band panel)
  addEventListener('keydown', e => {
    if (kitScreen.isOpen) {
      if (e.key === 'Escape') kitScreen.close();
      return; // the kit screen's keys are its own
    }
    if (e.key === 'Escape') {
      if (!bandPanel.hidden) toggleBand(false);
      else if (!panel.hidden) leave();
      return;
    }
    if (e.target.closest?.('input, select, textarea')) return;
    if (e.key.toLowerCase() === 'p' && panel.hidden) toggleBand();
  });
  const partyButton = document.querySelector('.menu-bar [data-label="Party"]');
  if (partyButton) {
    partyButton.hidden = false; // only a campaign has a band to show
    partyButton.onclick = () => toggleBand(true);
  }

  // the party card: the band's real numbers
  let lastCard = '';
  function renderCard() {
    const f = Object.values(campaign.band.fighters);
    const card = document.querySelector('.party-card dl');
    if (!card) return;
    const rows = [
      ['Fit fighters', `${f.filter(x => !x.wounded).length} / ${f.length}`],
      ['Wounded', f.filter(x => x.wounded).length],
      // LoYa: the lead rebel's level and the band's unspent perk points (spent in Rebel band, P)
      ['Lead level', levelOf(f[0])],
      ['Perk points', f.reduce((n, x) => n + Math.max(0, perkPoints(x)), 0)],
      ['Carried rounds', f.reduce((n, x) => n + kitRounds(x.kit), 0)],
      ['Reserve items', Object.values(campaign.stash).reduce((a, n) => a + n, 0)],
      ['Response', response(campaign).label],
      ['Heat', Math.round(campaign.world.heat)],
    ];
    const signature = JSON.stringify(rows);
    if (signature === lastCard) return;
    lastCard = signature;
    const count = parties.parties.find(p => p.kind === 'player')?.plate.querySelector('.pcount');
    if (count) count.textContent = String(f.filter(x => !x.wounded).length);
    card.replaceChildren(...rows.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, String(v))]));
  }
  renderCard();
  // LoYa: the lead rebel's kit and looks from the main screen (each rebel's own button is in the band panel)
  const partyCard = document.querySelector('.party-card dl')?.parentElement;
  if (partyCard && !partyCard.querySelector('.loya-loadout')) {
    const lead = Object.keys(campaign.band.fighters)[0];
    partyCard.append(
      el('button', {class: 'loya-loadout', title: 'Change the lead rebel\'s kit and looks in the hideout', onclick: () => openLoadout(campaign, lead) || toast('The hideout could not open.')}, 'Loadout and looks'),
    );
    const walk = campButton(el, campaign, save); // W16: the camp by the fire
    if (walk) partyCard.append(walk);
  }
  const hud = mountCampaignHud({
    campaign,
    travel,
    getSpeed,
    refresh: renderCard,
    rings,
    // LoYa (W25): the band panel at the promotion that can be paid now, if there is one
    openPromotion: () => {
      toggleBand(true);
      const b = bandPanel.querySelector('.path.ready button');
      b?.scrollIntoView({block: 'center'});
      b?.focus({preventScroll: true});
    },
    blocked: () => !!open || !bandPanel.hidden || kitScreen.isOpen,
    // LoYa (W70): two hours of digging in before the column comes; the world goes on meanwhile, as in a rest
    onDigIn: target => {
      travel.stop();
      const step = digIn(campaign, target, world.skip);
      stepHunters(0);
      const said = news(step);
      refreshWorld();
      greetRisen(step);
      renderCard();
      save();
      toast([`The band has dug in at ${trueName(target)}.`, said].filter(Boolean).join(' '), 6500);
    },
  });

  // LoYa: written into `names` itself, so the log follows a place's name as it changes hands
  const journal = mountJournal(campaign, Object.assign(names, NAMES, Object.fromEntries(Object.entries(SOURCES).map(([id, s]) => [id, s.name]))));

  const shell = mountCampaignShell({toggleBand, setSpeed, getSpeed});

  // ---------- each frame ----------
  let sinceCard = 0;
  function update(dt) {
    if (campaign.lost) return void showDefeat(campaign, {goBack: travel.goBack}); // LoYa: the camp fell a second time
    hud.update();
    shell.update();
    journal.update();
    if (open || !bandPanel.hidden || kitScreen.isOpen) return;
    // LoYa (W25): sent back on purpose to the enemy it left or lost to, the band meets it again without walking away first
    const goal = ignored && travel.party.route?.points?.at(-1);
    if (goal && contactAt(goal)?.id === ignored.id) ignored = null;
    const step = world.step(dt), // time, the convoys, the band's march, the hunters (WP-W5, W6, W11)
      healed = step.healed;
    stepHunters(0);
    news(step);
    if (step.territory.length || step.camp.length) refreshWorld();
    greetRisen(step);
    if (healed.length) {
      toast(`${healed.map(id => NAMES[id] || id).join(' and ')} ${healed.length > 1 ? 'are' : 'is'} fit again.`);
      save();
    }
    if ((sinceCard += dt) > 1) {
      sinceCard = 0;
      renderCard();
    }
    if (card && !near(travel.party, cardAt, CLEAR)) closeCard();
    if (open || !panel.hidden || !bandPanel.hidden) return;
    const at = {x: travel.party.x, z: travel.party.z};
    if (ignored && !near(at, ignored.at, CLEAR)) ignored = null;
    const c = contactAt(at);
    if (c && c.id !== ignored?.id) showEncounter(c);
  }
  // LoYa: back from a raid, the band still stands on the party it just fought; that fight is over, so its panel does not open again
  // at once (it would after every lost raid); as after Leave, the contact counts again once the band has moved off
  if (travel.party && justFought.size) {
    const c = contactAt({x: travel.party.x, z: travel.party.z});
    if (c && justFought.has(c.id)) ignored = c;
  }
  return {
    update,
    world, // the fixed-step world simulation (shared/campaign/world.js)
    get blocked() {
      return !!open || !bandPanel.hidden || kitScreen.isOpen;
    },
    clockText,
    showEncounter,
    contactAt,
    toggleBand,
    get open() {
      return open;
    },
    sources: () => parties.parties.filter(p => p.id && SOURCES[p.id] && !isGone(campaign, p.id)).map(p => p.id),
    byId,
  };
}
