// LoYa (GREATEST.md W74): who speaks for each place, and what they say about it. One person a place, known by what they do and never by a name
// (new names are Vincent's to give, docs/loya/YANTIS.md), with a portrait of the game's own townspeople
// (assets/textures/people/<id>.webp, tools/dev/efc/bake-village-faces.mjs). What they say follows what happened there: `open` on any day, `freed`
// and `again` in the week it was freed or freed once more, `afraid` and `with` by its mood (moods.js), `dead` in the week one of theirs died.
// Pure: no DOM.
import {ownerOf} from 'pp/shared/campaign/contacts.js';
import {isWarm, moodOf} from './moods.js';

const WEEK = 7; // days a thing that happened is what they speak of first
export const VOICES = {
  kastro: {
    who: 'the teacher',
    open: 'The school is open again. Some desks are empty, and I still read every name aloud.',
    freed: 'They had painted over the map of Yantis in my classroom. The children scraped it clean this morning.',
    again: 'They came back, and so did you. The children have stopped hiding their books.',
    afraid: 'Speak quietly. They stood at the school gate after your fight and wrote down names.',
    with: 'Ask for what you need. This city remembers who came up its streets for it.',
    dead: name => `I taught ${name} to write. Nobody sits at that desk now.`,
  },
  'agia-marina': {
    who: 'the net mender',
    open: 'The boats go out at dawn again. Take what we can spare. It is not much.',
    freed: 'They put a fence around our harbour. This morning we cut it up and hung the nets on the posts.',
    again: 'We pulled the boats up the beach and waited for you. Now they can go out again.',
    afraid: 'They came down to the quay after your fight. Nobody has put out a net since.',
    with: 'Nobody asks who eats at my table. Sit down and tell me what you need.',
    dead: name => `${name} mended nets faster than I do. I have left the last one as it was.`,
  },
  'fort-orion': {
    who: 'the grandmother',
    open: 'My kitchen was their guardroom. It smells of bread again.',
    freed: 'They built a wall around my house and never asked me. Look, the gate is open.',
    again: 'I told them you would be back. They would not believe an old woman.',
    afraid: 'They knocked on every door after your fight. I told them I was deaf.',
    with: 'Eat first. Then we talk about what you need.',
    dead: name => `${name} carried my water every morning. The bucket still stands by the well.`,
  },
  myrtia: {
    who: 'the baker',
    open: 'There is flour for this week. We share it out, and your band gets its part.',
    freed: 'They had a list of who was to go on the trucks. I lit my oven with it.',
    again: 'The oven went cold the day they came back. Do you smell that? It is warm again.',
    afraid: 'They count our loaves since your fight. Every one that is missing, they ask about.',
    with: 'A loaf for each of you. Look inside before you bite. Somebody may have written.',
    dead: name => `${name} came for bread before sunrise. I still bake one loaf too many.`,
  },
  pelekas: {
    who: 'the shepherd',
    open: 'We have goats and we have walls, and we keep to ourselves. But I am listening.',
    freed: 'My wife kept a green cloth at the bottom of a chest. It hangs on our door now.',
    again: 'They held my pasture for a while. The goats knew the way home, and so did you.',
    afraid: 'Their trucks came up our road after your fight. My dog still barks at night.',
    with: 'These hills have many paths. Ask me, and I will show you one they do not know.',
    dead: name => `${name} knew every goat by its bell. They still come to the gate at dusk.`,
  },
  korfos: {
    who: 'the carter',
    open: 'I drive this road every day, I see a lot, and I keep my mouth shut. What do you need?',
    freed: 'I drove to market today and nobody asked for my papers. So I went twice.',
    again: 'They stood on our road again for a while. My horse would not stop for them.',
    afraid: 'They turned my cart over after your fight. Do not stand so close to it.',
    with: 'There is room under the straw, for guns or for people.',
    dead: name => `${name} used to ride to market with me. I keep the seat free.`,
  },
  lithia: {
    who: 'the dyer',
    open: 'On dyeing days the river behind the mill runs green. That is how you know we are still here.',
    freed: 'They burned every green cloth they found. We are dyeing new ones, a shade darker.',
    again: 'Twice they have tried to wash the green out of us. It does not wash out.',
    afraid: 'I dye at night now. They came asking who buys the green cloth.',
    with: 'Each of you gets a piece of the green. No two are the same.',
    dead: name => `I dyed the cloth ${name} wore. I kept the other half of it.`,
  },
  vrisi: {
    who: 'the bell ringer',
    open: 'Six fighters once hid in our bell tower. I carried the soup up to them, all those steps.',
    freed: 'They had forbidden the bell. I have rung it all morning, and my arms hurt.',
    again: 'They tied up the bell again. It took me a minute to cut the rope.',
    afraid: 'The bell is silent this week. They are listening for it.',
    with: 'If you hear the bell twice, stay away. Once, and supper is ready.',
    dead: name => `I rang the bell for ${name}. The whole valley stood still.`,
  },
};

/** "the baker" */
export const whoOf = s => VOICES[s.id].who;
/** What they say first when the band comes to talk. */
export function voiceLine(c, s) {
  const V = VOICES[s.id],
    state = c.world.settlements[s.id] || {},
    lately = day => Number.isFinite(day) && c.world.clock.day - day < WEEK,
    dead = (c.band.fallen || []).filter(f => f.home === s.id && lately(f.day)).at(-1);
  if (dead) return V.dead(dead.name);
  if (moodOf(c, s) === 'afraid') return V.afraid;
  if (ownerOf(c, s) === 'resistance' && lately(state.taken)) return state.mood?.again ? V.again : V.freed;
  return isWarm(c, s) ? V.with : V.open;
}
