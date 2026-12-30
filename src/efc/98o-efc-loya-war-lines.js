/* LoYa W64 (GREATEST.md, 22 Dec 2026): what the allies say about this war. Text only; when each is said is 98p. Captions, no voices.
   { id, on: topic, if: a test on the fact, talk: [[speaker, line], ...] }. Speakers 0 and 1 take turns as in Partisan's banter-lines.js. On
   'home' speaker 0 is the one from there; on 'gun' speaker 1 is you. {name} the dead, {other} the one who died before them, {place} where,
   raid: true, not at the camp, which has these and its own (98p2). {town} a place by its true name, {held} the Occupier's name for it, {gun} what you carry. Rules for new lines: short, nothing the campaign
   does not know to be true, no he or she for the dead (the save does not say), no tears: grief is what is missing (YANTIS.md). */
const EFC_WAR_LINES = [
  // somebody died for good in the last week
  { id: 'gap', on: 'fallen', raid: true, talk: [[0, '{name} always walked on my left.'], [1, 'Leave the gap.'], [0, 'I am.']] },
  { id: 'count', on: 'fallen', talk: [[0, 'I count us, and I keep getting it wrong.'], [1, '{name}.'], [0, 'Yes.']] },
  { id: 'song', on: 'fallen', if: (f) => f.days > 0, talk: [[0, 'The song sounded wrong last night.'], [1, 'It was missing {name}.'], [0, 'Then we sing it wrong.']] },
  { id: 'beam', on: 'fallen', talk: [[0, 'Who carved {name} into the beam?'], [1, 'All of us. The knife went round.'], [0, 'It is crooked.'], [1, 'It is deep.']] },
  { id: 'road', on: 'fallen', raid: true, if: (f) => f.place && !f.here, talk: [[0, 'I keep thinking about {place}.'], [1, '{name} would tell you to watch the road.'], [0, 'I am watching the road.']] },
  { id: 'nearhere', on: 'fallen', if: (f) => f.here, talk: [[0, 'We lost {name} near here.'], [1, 'I know where we are.']] },
  { id: 'gunhome', on: 'fallen', if: (f) => f.gun, talk: [[0, "{name}'s gun came home."], [1, 'Who carries it?'], [0, 'Nobody has asked for it yet.']] },
  { id: 'both', on: 'fallen', raid: true, if: (f) => f.other, talk: [[0, '{other}. And now {name}.'], [1, 'Not here.'], [0, 'No. After.']] },

  // a place you freed in the last week
  { id: 'lamps', on: 'freed', if: (f) => f.days > 0 && !f.here, talk: [[0, '{town} had its lamps lit last night. All of them.'], [1, 'You could see that from the hills.'], [0, 'Good.']] },
  { id: 'cloth', on: 'freed', if: (f) => !f.here, talk: [[0, 'Green cloth on every door in {town}.'], [1, 'Where did they find so much?'], [0, 'They had it hidden. Every one of them had it hidden.']] },
  { id: 'true', on: 'freed', talk: [[0, 'An old woman in {town} asked me if it was true.'], [1, 'What did you say?'], [0, 'I said, go outside and look.']] },
  { id: 'sign', on: 'freed', if: (f) => f.held && !f.here, talk: [[0, 'They took down the sign that said {held}.'], [1, 'What does it say now?'], [0, 'Nothing. Everybody knows it is {town}.']] },
  { id: 'again', on: 'freed', if: (f) => f.more && !f.here, talk: [[0, 'They will want {town} back.'], [1, 'They can want.']] },

  // a place they took back, a place that held
  { id: 'backin', on: 'lost', if: (f) => !f.here, talk: [[0, 'They are back in {town}.'], [1, 'I know.'], [0, 'We told those people it was over.'], [1, 'Then we go and tell them again.']] },
  { id: 'hidecloth', on: 'lost', if: (f) => !f.here, talk: [[0, 'They will be taking down the green cloth in {town}.'], [1, 'Taking it down is not throwing it away.']] },
  { id: 'ours', on: 'held', talk: [[0, '{town} is still ours. I keep saying it.'], [1, 'Say it quieter.']] },
  { id: 'bread', on: 'held', talk: [[0, 'The morning after, {town} baked for all of us.'], [1, 'Is there any left?'], [0, 'There was.']] },

  // the speaker's own home
  { id: 'dooropen', on: 'home', if: (f) => f.ours && !f.here && !f.local, talk: [[0, 'Word from home, from {town}. One line.'], [1, 'What does it say?'], [0, 'The door is open.']] },
  { id: 'sticks', on: 'home', if: (f) => f.ours && !f.here && !f.local, talk: [[0, 'I went home. To {town}. I just walked in.'], [1, 'And?'], [0, 'The door sticks. It always did.']] },
  { id: 'stayed', on: 'home', if: (f) => f.free && f.local, talk: [[0, '{town} is free. So I came here.'], [1, 'You could have stayed home.'], [0, 'That is why I came.']] },
  { id: 'kitchen', on: 'home', if: (f) => !f.free && !f.here, talk: [[0, 'They are still in {town}.'], [1, 'In your street?'], [0, 'In my kitchen, for all I know.']] },
  { id: 'creaks', on: 'home', if: (f) => !f.free && !f.here, talk: [[0, 'When we go to {town}, let me go in first.'], [1, 'Why you?'], [0, 'I know which steps creak.']] },
  { id: 'bicycle', on: 'home', if: (f) => f.here, talk: [[0, 'I learned to ride a bicycle in {town}.'], [1, 'And?'], [0, 'And I know every wall you can fall behind.']] },
  { id: 'notout', on: 'home', if: (f) => f.here && f.free, talk: [[0, 'This is my home. I am not leaving it twice.'], [1, 'Nobody is asking you to.']] },

  // the gun you carry
  { id: 'older', on: 'gun', if: (g) => g.old, talk: [[0, 'That {gun} is older than any of us.'], [1, 'It still shoots straight.'], [0, 'So did my grandmother.']] },
  { id: 'press', on: 'gun', if: (g) => g.old, talk: [[0, 'My grandfather buried a gun like that under the olive press.'], [1, 'Did he ever dig it up?'], [0, 'We did.']] },
  { id: 'finished', on: 'gun', if: (g) => !g.old && !g.issue, talk: [[0, 'Where did you get the {gun}?'], [1, 'From somebody who had finished with it.']] },
  { id: 'wash', on: 'gun', talk: [[0, 'You clean that {gun} more than you wash.'], [1, 'The {gun} has to work tomorrow.']] },
  { id: 'deliver', on: 'gun', if: (g) => g.issue, talk: [[0, 'Half the band carries the {gun} now.'], [1, 'They keep delivering them.'], [0, 'We should send a card.']] },

  // the sky
  { id: 'socks', on: 'rain', raid: true, talk: [[0, 'My boots are full of rain.'], [1, 'They will not hear you coming.'], [0, 'They will hear my boots.']] },
  { id: 'olives', on: 'rain', raid: true, talk: [[0, 'Good rain. The olives needed it.'], [1, 'You are soaked.'], [0, 'The olives needed it.']] },
  { id: 'ourrain', on: 'rain', talk: [[0, 'They hate our rain.'], [1, 'Everybody hates our rain.'], [0, 'I like it more than I did.']] },
  { id: 'hands', on: 'fog', talk: [[0, 'I cannot see a thing.'], [1, 'Then neither can they.']] },
  { id: 'harbour', on: 'fog', talk: [[0, 'My father fished in fog like this.'], [1, 'How did he find the harbour?'], [0, 'He stopped talking and listened.']] },
  { id: 'street', on: 'night', talk: [[0, 'After, I want a street with every lamp lit.'], [1, 'They have lamps.'], [0, 'I want ours.']] },
  { id: 'stars', on: 'night', if: (f) => f.clear, talk: [[0, 'The same stars as before they came.'], [1, 'Too high to take down.']] },
];
