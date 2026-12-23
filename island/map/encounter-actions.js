// The encounter panel's choices (WP-W8): what both sides bring and the ground, then Attack, Prepare an ambush (two hours
// digging in, then the attack), Withdraw leaving a rearguard (hunters only: they have caught the band) and Leave (not
// from hunters). The rules are in shared/campaign/stances.js; this only draws the buttons. Keyboard: they are plain
// buttons and a select, in reading order.
import {stancesFor, PREPARE_HOURS, HUNTER_REST_HOURS, SCATTER_REST_HOURS} from 'pp/shared/campaign/stances.js';

const GROUND = {road: 'on the road', plain: 'open country', forest: 'forest', mountain: 'mountains', steep: 'steep ground', snow: 'snow'};

/** "Your band: 7 of 8 fighters fit · forest" */
export function sidesLine(el, {campaign, fit, ground}) {
  const all = Object.keys(campaign.band.fighters).length;
  return el('p', {class: 'enc-sides'}, `Your band: ${fit.length} of ${all} fighters fit · ${GROUND[ground] || ground || 'open country'}`);
}

/**
 * The action row. opts: {el, kind, patrol (a post that walks), caught (hunters on the hunt), verb, canAttack, fit: [ids], camp (they are at your camp: you defend it), names: {id: name}, onAttack, onPrepare,
 * onRearguard(id), onScatter, onLeave}.
 */
export function actionRow({el, kind, patrol, caught, verb, canAttack, fit, names, camp, onAttack, onPrepare, onRearguard, onScatter, onLeave}) {
  const can = stancesFor(kind, {caught, fit: fit.length, patrol});
  const pick = can.rearguard
    ? el(
        'select',
        {id: 'enc-rearguard-who', 'aria-label': 'Who holds the rear, and comes back wounded'},
        fit.map(id => el('option', {value: id}, names[id] || id)),
      )
    : null;
  return el(
    'div',
    {class: 'enc-actions'},
    el('button', {class: 'primary', id: 'enc-attack', disabled: !canAttack, onclick: onAttack}, verb),
    can.prepare
      ? el(
          'button',
          {
            id: 'enc-prepare',
            disabled: !canAttack,
            title: `${PREPARE_HOURS} hours to dig in: the fight starts behind sandbags`,
            onclick: onPrepare,
          },
          `${camp ? 'Prepare the defence' : 'Dig in first, then ambush'} (${PREPARE_HOURS} h)`,
        )
      : null,
    can.rearguard
      ? el(
          'span',
          {class: 'enc-rearguard'},
          el('label', {}, 'Who holds the rear, and comes back wounded ', pick),
          el(
            'button',
            {
              id: 'enc-rearguard',
              disabled: !fit.length,
              title: `The band gets away; the rearguard comes back wounded; the hunters go home for ${HUNTER_REST_HOURS} hours`,
              onclick: () => onRearguard(pick.value),
            },
            'Withdraw, leaving a rearguard',
          ),
        )
      : null,
    // LoYa: nobody is fit to fight or to hold the rear; there is always a way out
    can.scatter
      ? el(
          'button',
          {
            class: 'primary',
            id: 'enc-scatter',
            title: `The wounded get away; up to a third of the stash stays behind; the hunters go home for ${SCATTER_REST_HOURS} hours`,
            onclick: onScatter,
          },
          'Scatter into the hills',
        )
      : null,
    el(
      'button',
      {
        id: 'enc-leave',
        disabled: !can.leave,
        title: can.leave ? null : can.scatter ? 'They have caught you: scatter' : 'They have caught you: fight, or leave a rearguard',
        onclick: onLeave,
      },
      'Leave',
    ),
  );
}
