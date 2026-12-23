// Campaign overview: durable objectives, current travel state and concise next-step guidance without demo statistics.
import {operation} from 'pp/shared/campaign/operations.js';
import {firstHour} from 'pp/loya/first-hour.js';
import {campHuntStatus} from 'pp/loya/camp-hunt.js';
import {relief, reliefText} from 'pp/loya/relief.js';
import {canDigIn, PREPARE_HOURS} from 'pp/shared/campaign/stances.js';
import {goalLine} from 'pp/loya/yantov.js';
import {byId, provinceAt} from './island.js';
import {squadMin} from 'pp/loya/fallen.js';
import {ARMS} from 'pp/shared/inventory/arms.js';
import {kitCounts} from 'pp/shared/campaign/loot-report.js';

export function kitRounds(kit) {
  const counts = kitCounts({fighter: kit});
  return [...new Set(Object.values(ARMS).map(a => a.round))].reduce((n, slug) => n + (counts[slug] || 0), 0);
}
export function mountCampaignHud({campaign, travel, getSpeed, blocked, refresh, rings = null, openPromotion = null, onDigIn = null}) {
  document.body.classList.add('campaign-active');
  const objective = document.createElement('section');
  objective.className = 'campaign-objective hud';
  objective.setAttribute('aria-label', 'Campaign objective');
  objective.innerHTML =
    '<h2>Establish a foothold</h2><p class="objective-next"></p><p class="objective-camp" hidden></p><p class="objective-relief" hidden></p><button type="button" class="objective-relief-go" hidden></button><button type="button" class="objective-dig" hidden></button><button type="button" class="objective-go" hidden></button><details><summary>Operation progress <span></span></summary><ul></ul></details>';
  document.querySelector('main').append(objective);
  // LoYa (W25): the first hour's steps lead to a place on the map or to the band panel
  let lesson = null,
    led = false; // the map has opened with the first raid in view, not under this panel
  const go = objective.querySelector('.objective-go');
  go.onclick = () => (lesson?.band ? openPromotion?.() : lesson?.target && travel.look(lesson.target.x, lesson.target.z));
  // LoYa (W55): a column on its way to a freed place, and whether the band can be there in time
  const relieve = objective.querySelector('.objective-relief'),
    relieveGo = objective.querySelector('.objective-relief-go');
  let due = null,
    dueAt = 0; // (a path across the island is looked for: once a second is enough)
  relieveGo.onclick = () => {
    const s = due && byId(due.target);
    if (s) travel.look(s.x, s.z);
  };
  // LoYa (W70): the band waits there and has the time to dig in
  const dig = objective.querySelector('.objective-dig');
  dig.textContent = `Prepare the defence (${PREPARE_HOURS} h)`;
  dig.title = `${PREPARE_HOURS} hours to dig in: you fight for it with sandbags and mines on the ways in`;
  dig.onclick = () => {
    if (!due || blocked() || !canDigIn(campaign, relief(campaign, travel.nav, travel.party))) return;
    onDigIn?.(due.target);
    dueAt = 0;
  };
  const route = document.createElement('section');
  route.className = 'campaign-route hud';
  route.setAttribute('aria-label', 'Travel status');
  route.innerHTML = '<strong></strong><p></p>';
  document.querySelector('main').append(route);
  const menu = document.querySelector('.menu-bar');
  const button = (id, text, action) => {
    const b = document.createElement('button');
    b.id = id;
    b.textContent = text;
    b.onclick = action;
    menu.append(b);
    return b;
  };
  button('centre-band', 'Find band · F', () => travel.focus());
  const stop = button('stop-march', 'Stop travel', () => {
    if (!blocked()) travel.stop();
  });
  stop.title = 'Cancel the route. The campaign clock keeps running.';
  const help = document.createElement('details');
  help.className = 'campaign-help';
  help.innerHTML =
    '<summary>Controls</summary><div><strong>Move your band</strong><p>Click land to travel. Drag to move the map. Scroll to zoom.</p><p><kbd>F</kbd> find band · <kbd>P</kbd> rebel band<br><kbd>Space</kbd> pause · <kbd>1</kbd>–<kbd>3</kbd> speed<br><kbd>WASD</kbd> pan · <kbd>Q</kbd> / <kbd>E</kbd> rotate</p><p>Map key: green is the Resistance, red is the Occupier, gold is independent.</p><p>Reach a free or independent place to rest. Search bodies after a fight for rounds and better kit.</p></div>';
  menu.append(help);
  const partyButton = menu.querySelector('[data-label="Party"]');
  if (partyButton) partyButton.textContent = 'Rebel band · P';
  const title = document.querySelector('.party-card h2');
  if (title) title.textContent = 'Your band';
  let signature = '',
    nextAt = 0;
  function update() {
    if (performance.now() < nextAt) return;
    nextAt = performance.now() + 200;
    refresh();
    const op = operation(campaign),
      fighters = Object.values(campaign.band.fighters);
    const fit = fighters.filter(f => !f.wounded).length;
    const rounds = fighters.reduce((n, f) => n + kitRounds(f.kit), 0);
    const goal = travel.party.route?.points?.at(-1),
      speed = getSpeed();
    const won = !!campaign.ending; // LoYa (W24, W41): nothing is left to take, so no lesson and no foothold to win
    lesson = won ? null : firstHour(campaign);
    if (!led && campaign.world.openingSeen !== false) { // (the introduction ends with the camera on the band)
      led = true;
      const t = lesson?.step.id === 'raid' && lesson.target,
        at = travel.party;
      if (t && !at.route && Math.hypot(t.x - at.x, t.z - at.z) < 60) travel.look((t.x + at.x) / 2, (t.z + at.z) / 2);
    }
    // LoYa (W31): the camp in danger stays in view until it is dealt with
    const hunt = campHuntStatus(campaign),
      danger = objective.querySelector('.objective-camp'),
      warning = hunt.level > 1 ? `${hunt.text} ${hunt.advice}`.trim() : '';
    danger.hidden = !warning;
    if (danger.textContent !== warning) danger.textContent = warning;
    if (performance.now() >= dueAt) {
      dueAt = performance.now() + 1000;
      due = relief(campaign, travel.nav, travel.party);
      const text = reliefText(due);
      relieve.hidden = relieveGo.hidden = !text;
      if (relieve.textContent !== text) relieve.textContent = text;
      dig.hidden = !canDigIn(campaign, due);
      if (due) relieveGo.textContent = `Show ${due.name}`;
    }
    const state = JSON.stringify([op, fit, rounds, goal, speed, blocked(), won, lesson, goalLine(campaign)]);
    if (state === signature) return;
    signature = state;
    const steps = lesson ? lesson.steps.map(s => [s.done, s.title]) : [
      [op.convoy, 'Intercept a convoy'],
      [op.victories >= 3, `Win three battles (${Math.min(3, op.victories)}/3)`],
      [op.fort, 'Free Fort Orion'],
    ];
    objective.querySelector('summary span').textContent = `${steps.filter(([done]) => done).length}/${steps.length}`;
    objective.querySelector('h2').textContent = won ? 'Yantis is free' : lesson ? lesson.step.title : op.complete ? 'Free Yantis' : 'Establish a foothold';
    objective.querySelector('details').hidden = won;
    go.hidden = !(lesson?.band ? openPromotion : lesson?.target);
    go.textContent = lesson?.band ? 'Open the rebel band' : 'Show on the map';
    if (lesson?.target) rings?.show('first-hour', lesson.target.x, lesson.target.z, 9, '#f6e7b0');
    else rings?.hide('first-hour');
    const list = objective.querySelector('ul');
    list.replaceChildren(
      ...steps.map(([done, text]) => {
        const li = document.createElement('li');
        li.textContent = `${done ? '✓' : '○'} ${text}`;
        li.classList.toggle('complete', done);
        return li;
      }),
    );
    objective.querySelector('.objective-next').textContent = won
      ? 'No place on the island is theirs any more.'
      : lesson
      ? lesson.text
      : op.complete
      ? goalLine(campaign) || 'Foothold secured. Keep building your resistance.' // LoYa (W22)
      : fit < squadMin(campaign)
        ? 'Recover at a safe place. Roadblocks need 2–4 fit fighters; larger battles need ' + (squadMin(campaign) < 6 ? 'everyone you have.' : 'six.')
        : rounds === 0
          ? 'Check your kits: no carried ammunition. Equip recovered supplies before fighting.'
          : !op.convoy
            ? campaign.world.parties.some(p => p.id === 'oros-roadblock' && p.state === 'destroyed')
              ? 'Next: intercept a convoy. Loot its escort for weapons and ammunition.'
              : 'Start with the Oros roadblock: ten guards, 2–4 rebels. Loot supplies before intercepting a convoy.'
            : op.victories < 3
              ? 'Next: win more battles, recover supplies and prepare your band.'
              : 'Next: free Fort Orion to secure your foothold.';
    route.querySelector('strong').textContent = goal
      ? `${speed ? 'Travelling' : 'Travel paused'} · ${provinceAt(goal.x, goal.z).name}`
      : 'No travel order';
    route.querySelector('p').textContent = goal
      ? 'Route marked on the map. Stop travel cancels this order.'
      : 'Click land to set a route. The clock starts when you move.';
    stop.disabled = !goal || blocked();
  }
  update();
  return {update};
}

/** Put each fighter's kit/build actions beside their readiness, rather than in two separate repeated lists. */
export function organiseBand(panel, campaign) {
  for (const card of panel.querySelectorAll('[data-squad]')) {
    const id = card.dataset.squad,
      f = campaign.band.fighters[id];
    const ready = document.createElement('p');
    ready.className = 'fighter-readiness';
    ready.textContent = `${f.wounded ? `Recovering · ${Math.ceil(f.healIn)} h` : 'Fit for deployment'} · ${kitRounds(f.kit)} carried rounds`;
    card.prepend(ready);
    if (f.homeName) {
      const from = document.createElement('small'); // LoYa (W17): the place each fighter comes from
      from.className = 'fighter-home';
      from.textContent = `From ${f.homeName}${f.joined > 0 ? ` · joined on day ${f.joined}` : ''}`;
      ready.after(from);
    }
    const actions = document.createElement('div');
    actions.className = 'fighter-actions';
    for (const selector of ['.kit-open', '.gun-open']) {
      const b = panel.querySelector(`${selector}[data-id="${id}"]`);
      if (!b) continue;
      b.setAttribute('aria-label', b.textContent);
      b.textContent = selector === '.kit-open' ? 'Kit & ammunition' : 'Weapon build';
      actions.append(b);
    }
    card.append(actions);
  }
  for (const box of panel.querySelectorAll('.kit-buttons'))
    if (!box.children.length) {
      box.previousElementSibling?.remove();
      box.remove();
    }
  const stash = panel.querySelector('.stash-list');
  if (stash && !stash.children.length) {
    const li = document.createElement('li');
    li.className = 'empty-stash';
    li.textContent = 'No reserve equipment. Each fighter carries their own kit. Recover supplies from combat to build your stash.';
    stash.append(li);
  }
  const roster = panel.querySelector('.squad-cards');
  const recovery = [...panel.querySelectorAll('h3')].find(h => h.textContent === 'Recovery and resupply');
  const reserve = stash?.previousElementSibling;
  const jumps = document.createElement('nav');
  jumps.className = 'band-jumps';
  jumps.setAttribute('aria-label', 'Band sections');
  for (const [label, target] of [
    ['Fighters', roster],
    ['The camp', panel.querySelector('#camp-title')], // LoYa (W31)
    ['Recovery & trade', recovery],
    ['Reserve stash', reserve],
    ['Saves', panel.querySelector('#saves-title')], // LoYa
  ]) {
    if (!target) continue;
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = () => {
      target.scrollIntoView({block: 'start'});
      target.focus({preventScroll: true});
    };
    jumps.append(b);
    target.tabIndex = -1;
    target.setAttribute('aria-label', label);
    target.classList.add('band-section');
  }
  panel.querySelector('#band-title')?.after(jumps);
  const footer = panel.querySelector(':scope > .enc-actions');
  if (footer) footer.classList.add('panel-footer');
}
