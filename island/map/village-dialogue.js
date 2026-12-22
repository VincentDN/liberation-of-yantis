// Fullscreen village representative, keyboard choices and transaction-backed visible persuasion results.
import {persuasion} from 'pp/shared/campaign/dialogue.js';
import {placeWord, villageTransaction} from 'pp/shared/campaign/village.js';
import {rememberFocus, trapTab} from 'pp/shared/modal.js';
export function villageDialogue({el, campaign, settlement, save, refresh}) {
  const word = placeWord(settlement);
  const restore = rememberFocus(() => document.querySelector('#village-talk'));
  const panel = el('dialog', {class: 'village-dialogue', 'aria-modal': 'true', 'aria-labelledby': 'speaker-name'});
  const portrait = el('div', {class: 'village-portrait', 'aria-hidden': 'true'});
  portrait.innerHTML =
    '<svg viewBox="0 0 300 400"><path fill="#343d35" d="M20 400L40 280Q150 220 260 280L280 400Z"/><path fill="#aa8766" d="M120 210H180V280H120Z"/><ellipse fill="#b99b78" cx="150" cy="150" rx="65" ry="90"/><path fill="#414038" d="M83 148Q65 40 150 45Q230 40 216 150L198 105L105 100Z"/><path fill="#44423b" d="M90 175Q150 218 210 175L195 220L150 252L105 220Z"/><path stroke="#282b29" stroke-width="5" d="M110 143H132M168 143H190M145 180H160"/><path fill="#827956" d="M110 244L150 280L195 244L218 290L150 335L80 290Z"/></svg>';
  const output = el(
    'p',
    {class: 'dialogue-result', role: 'status', 'aria-live': 'polite'},
    'We can help each other, but our supplies are limited.',
  );
  function close() {
    panel.close();
    panel.remove();
    refresh();
    restore();
  }
  function attempt(topic) {
    try {
      const r = villageTransaction(campaign, save, next => persuasion(next, settlement, topic));
      output.textContent = `D20: ${r.die} + ${r.modifier} trust as a free ${word} = ${r.die + r.modifier}; target ${r.target}. ${r.success ? 'Success.' : 'Unsuccessful.'} ${r.success ? (topic === 'barter' ? 'Barter costs are reduced by another 10 percentage points this week. Return to supplies to exchange items.' : `${r.fighter}, of ${settlement.name}, joined, healthy and unequipped. One meal spent.`) : 'No items or meals spent; trade and volunteers stay as they were.'} This decision is saved for this week.`;
    } catch (err) {
      output.textContent = err.message;
    }
  }
  const buttons = [
    el('button', {onclick: () => attempt('barter')}, 'A · Ask for better prices (D20, 12 or more)'),
    el('button', {onclick: () => attempt('recruit')}, 'B · Ask for an extra volunteer (D20, 14 or more)'),
    el(
      'button',
      {
        onclick: () => {
          output.textContent =
            'A free place adds 3 to your roll. Each question has one roll per place per week. An extra volunteer needs a free place, a free band slot and one meal. It adds an extra volunteer without using the regular weekly volunteers. Barter still requires items of sufficient value.';
        },
      },
      'C · Explain the terms',
    ),
    el('button', {onclick: close}, 'D · Return to supplies'),
  ];
  panel.append(
    portrait,
    el(
      'section',
      {class: 'dialogue-copy'},
      el('h2', {id: 'speaker-name'}, `${settlement.name} · ${word[0].toUpperCase()}${word.slice(1)} representative`),
      el('p', {}, 'A roll of a D20, plus 3 in a free place. One try per question each week.'),
      output,
      ...buttons,
    ),
  );
  panel.addEventListener('keydown', e => {
    e.stopPropagation();
    const i = 'abcd'.indexOf(e.key.toLowerCase());
    if (i >= 0 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      e.stopPropagation();
      buttons[i].click();
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  });
  panel.addEventListener('cancel', e => {
    e.preventDefault();
    close();
  });
  document.body.append(panel);
  trapTab();
  panel.showModal();
  buttons[0].focus();
}
