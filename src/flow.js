// The game's screen flow as a pure state machine: title -> overworld -> raid -> debrief -> overworld (or the end); title <-> range.
export const SCREENS = ['title', 'overworld', 'raid', 'debrief', 'end', 'range', 'operator'];

const NEXT = {
  title: { start: 'overworld', continue: 'overworld', range: 'range' },
  range: { leave: 'title' },
  overworld: { launch: 'raid', prepare: 'operator', quit: 'title', lost: 'end' },
  operator: { ready: 'raid', cancel: 'overworld' },
  raid: { extracted: 'debrief', killed: 'debrief', timeout: 'debrief' },
  debrief: { back: 'overworld', won: 'end', lost: 'end' },
  end: { again: 'title' },
};

/** Returns the next screen, or throws when the event is not allowed on this screen. */
export function next(screen, event) {
  const to = NEXT[screen] && NEXT[screen][event];
  if (!to) throw new Error(`no '${event}' from '${screen}'`);
  return to;
}
