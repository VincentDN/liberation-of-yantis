/* LoYa: the engine draws a small picture of every gun and outfit (45 of them) one after the other after each page load: at the title, and on the
   operator screen before a raid. Each holds the page up while the graphics card hands it back. They are for the old class, outfit and gun screens,
   which no menu of LoYa opens; its own item pictures are 52. They now wait until such a screen opens, or a match that is not a raid starts.
   EFC_OLDTHUMB.off = true before the page has started: the old way. */
const EFC_OLDTHUMB = { off: false, on: false, asked: false, screens: ['classes', 'skins', 'arsenal'] };
const efcOldThumbStart0 = thumbsStart, efcOldThumbWant0 = thumbsWant;
thumbsStart = function () { // eslint-disable-line no-func-assign
  if (EFC_OLDTHUMB.off || EFC_OLDTHUMB.on) return efcOldThumbStart0();
  EFC_OLDTHUMB.asked = true; return undefined;
};
thumbsWant = function (key) { if (EFC_OLDTHUMB.off || EFC_OLDTHUMB.on) efcOldThumbWant0(key); }; // eslint-disable-line no-func-assign
function efcOldThumbGo() { const O = EFC_OLDTHUMB; if (O.on) return; O.on = true; if (O.asked) thumbsStart(); }
efcOn('ui:screen', (name) => { if (EFC_OLDTHUMB.screens.includes(name) || (name === 'deploy' && !(UI.flow && UI.flow.raid) && !efcRaidMode())) efcOldThumbGo(); });
const efcOldThumbMatch0 = startMatch;
startMatch = function (...a) { const r = efcOldThumbMatch0(...a); if (!efcRaidMode()) efcOldThumbGo(); return r; }; // eslint-disable-line no-func-assign
