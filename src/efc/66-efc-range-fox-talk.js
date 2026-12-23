/* Talking to Kaiser Cat on the Tutorial & Firing Range (ROADMAP S31): F while looking at him opens a dialogue at the bottom of the screen
   in Claudov's main-menu look (Inter capitals, grey lines that turn white with the flat green dot on hover or focus; no eyebrow text, no
   coloured edge stripes). His answers are Vincent's own words from the 9 Dec Sheepdog card, lightly tidied. The match keeps running:
   the cursor is freed without a pause (a hidden .efc-ov marker, as the range workbench does), keys stay in the dialogue, and 1 to 5,
   the arrows, Enter and Escape work it from the keyboard. */
const EFC_FOX_TALK = {
  hello: 'Welcome to the range. I\'m Kaiser Cat, I make this game. Ask me anything.',
  topics: [
    { q: 'Why did you make this game?', a: [
      'Man, I love Mount & Blade: Warband and Tarkov. And it kept me awake at night: in Tarkov the PvE shooting is so fun, modding guns is so fun, right? But it means nothing. You\'re some random scav doing it only for money.',
      'LoYa exists because of one simple idea: what if extraction meant something? In Yantis you don\'t fight and kill because you\'re a mercenary. You\'re here to take back your land. Every gun matters, every fighter matters, every bullet matters.',
      'That\'s it, really. It\'s not bigger than that.'] },
    { q: 'What is Yantis based on?', a: [
      'Yantis is heavily inspired by Greece and Bosnia. Greece was the setting of the Antistasi mod, where this idea began. I hiked extensively in both Bosnia and Greece, and the people, culture and landscape always spoke to me.',
      'Rather than set LoYa in a real place, I had this idea of a fictional country lost in time: rustic, up against a technological and evil Empire.'] },
    { q: 'What is that music? And the language?', a: [
      'I asked Claude to design a fictional language for me, loosely based on the Mediterranean. So the music is folksy, and that\'s what you\'re hearing: the made-up language makes it sound much more natural.',
      'The enemy gets a language of its own too. That idea comes from Abiotic Factor.'] },
    { q: 'What are your future plans? Better graphics?', a: [
      'I actually don\'t think you need intense graphics. I want the game to be wider, not deeper: big battles built in a simple 3D engine, with good animations.',
      'Maybe I\'m getting old (I\'m 35), but I feel we lost the plot on graphics. Burning GPU to paint a million details on screen, it\'s exhausting. LoYa is about having only what we need to tell this story, to make you care.'] },
  ],
  again: 'Ask me anything.',
  bye: 'See you out there.',
  el: null, mark: null, css: null, open: false,
};

function efcFoxTalkCss() {
  if (EFC_FOX_TALK.css) return;
  const st = EFC_FOX_TALK.css = document.createElement('style');
  st.textContent = `
.efc-fox{position:fixed;left:50%;bottom:clamp(24px,7vh,80px);transform:translateX(-50%);width:min(820px,calc(100vw - 48px));z-index:44;display:none;
  padding:clamp(18px,2.6vh,28px) clamp(20px,2.4vw,34px);background:rgba(10,12,9,.82);color:var(--paper,#f2eee3);font-family:var(--display,Inter,system-ui,sans-serif)}
.efc-fox.on{display:block}
.efc-fox h2{margin:0;font:700 clamp(24px,3.4vh,34px)/1 var(--display,Inter,sans-serif);letter-spacing:.04em;text-transform:uppercase;color:var(--paper,#f2eee3)}
.efc-fox .efc-fox-role{margin:6px 0 14px;font:500 clamp(13px,1.6vh,15px)/1 var(--display,Inter,sans-serif);letter-spacing:.1em;text-transform:uppercase;color:rgba(242,238,227,.45)}
.efc-fox .efc-fox-say p{margin:0 0 10px;font:400 clamp(15px,1.9vh,18px)/1.5 var(--display,Inter,sans-serif);color:rgba(242,238,227,.88);max-width:68ch}
.efc-fox .efc-fox-opts{display:flex;flex-direction:column;margin:8px -24px 0 -26px}
.efc-fox-btn{position:relative;display:block;width:100%;padding:7px 24px 7px 26px;border:0;background:none;box-shadow:none;text-align:left;cursor:pointer}
.efc-fox-btn b{font:600 clamp(14px,1.8vh,17px)/1.25 var(--display,Inter,sans-serif);letter-spacing:.08em;text-transform:uppercase;color:rgba(242,238,227,.5);transition:color .2s ease}
.efc-fox-btn i{font-style:normal;margin-right:12px;color:rgba(242,238,227,.3)}
.efc-fox-btn::after{content:"";position:absolute;left:3px;top:50%;width:8px;height:8px;margin-top:-4px;border-radius:50%;background:#1a6b5e;opacity:0;transform:scale(.3);
  transition:opacity .2s ease,transform .25s cubic-bezier(.3,1.4,.5,1)}
.efc-fox-btn.seen b{color:rgba(242,238,227,.32)}
.efc-fox-btn:hover b,.efc-fox-btn:focus-visible b,.efc-fox-btn:focus b{color:var(--paper,#f2eee3)}
.efc-fox-btn:hover::after,.efc-fox-btn:focus-visible::after,.efc-fox-btn:focus::after{opacity:1;transform:none}
.efc-fox-btn,.efc-fox-btn:hover,.efc-fox-btn:focus,.efc-fox-btn:active{outline:none;border:0;background:none;box-shadow:none}
@media (min-height:1200px) and (min-width:1800px){.efc-fox{zoom:1.333}}
@media (min-height:2000px) and (min-width:3000px){.efc-fox{zoom:2}}
@media (prefers-reduced-motion: reduce){.efc-fox-btn b,.efc-fox-btn::after{transition:none}}`;
  document.head.append(st);
}
/* A long answer comes one paragraph at a time, so the box stays under his face: Go on, and at the end back to the questions */
function efcFoxTalkSay(lines, at = 0) {
  const T = EFC_FOX_TALK, el = T.el, more = at < lines.length - 1; T.next = () => (more ? efcFoxTalkSay(lines, at + 1) : efcFoxTalkShow([T.again]));
  el.querySelector('.efc-fox-say').innerHTML = `<p>${esc(lines[at])}</p>`;
  el.querySelector('.efc-fox-opts').innerHTML = `<button type="button" class="efc-fox-btn" data-i="next"><b><i>1</i>${more ? 'Go on' : 'Ask something else'}</b></button><button type="button" class="efc-fox-btn" data-i="bye"><b><i>2</i>Goodbye</b></button>`;
  el.querySelector('.efc-fox-btn').focus({ preventScroll: true });
}
/* Shows his line(s) and the questions (the ones asked already in a dimmer grey), the last option ends the talk */
function efcFoxTalkShow(lines) {
  const T = EFC_FOX_TALK, el = T.el;
  el.querySelector('.efc-fox-say').innerHTML = lines.map((l) => `<p>${esc(l)}</p>`).join('');
  const opts = T.topics.map((t, i) => `<button type="button" class="efc-fox-btn${t.seen ? ' seen' : ''}" data-i="${i}"><b><i>${i + 1}</i>${esc(t.q)}</b></button>`);
  opts.push(`<button type="button" class="efc-fox-btn" data-i="bye"><b><i>${T.topics.length + 1}</i>Goodbye</b></button>`);
  el.querySelector('.efc-fox-opts').innerHTML = opts.join('');
  el.querySelector('.efc-fox-btn').focus({ preventScroll: true });
}
function efcFoxTalkPick(i) {
  const T = EFC_FOX_TALK;
  if (i === 'next') { T.next?.(); if (typeof sfxUi === 'function') sfxUi('click'); return; }
  if (i === 'bye' || i === T.topics.length) { efcFoxTalkClose(); return; }
  const t = T.topics[i]; if (!t) return;
  t.seen = true; efcFoxTalkSay(t.a);
  if (typeof sfxUi === 'function') sfxUi('click');
}
/* F on Kaiser Cat (efcRangeTakeItem) */
function efcFoxTalk() {
  const T = EFC_FOX_TALK;
  if (T.open || MATCH.state !== 'playing' || !PL.ent.alive) return false;
  efcFoxTalkCss();
  if (!T.el) {
    T.el = Object.assign(document.createElement('div'), { className: 'efc-fox', role: 'dialog' });
    T.el.setAttribute('aria-label', 'Kaiser Cat');
    T.el.innerHTML = '<h2>Kaiser Cat</h2><div class="efc-fox-role">Game developer</div><div class="efc-fox-say" aria-live="polite"></div><div class="efc-fox-opts"></div>';
    T.el.addEventListener('click', (e) => { const b = e.target.closest('.efc-fox-btn'); if (b) efcFoxTalkPick(/^\d/.test(b.dataset.i) ? +b.dataset.i : b.dataset.i); });
  }
  if (!T.mark) { T.mark = document.createElement('div'); T.mark.className = 'efc-ov efc-fox-mark'; T.mark.style.display = 'none'; }
  for (const k in KEYS) KEYS[k] = false;
  PL.held = false; PL.queued = false; PL.adsWant = false;
  document.body.append(T.mark, T.el);
  T.open = true; EFC_FOX.talking = true; EFC_FOX.talked = true;
  if (document.pointerLockElement) document.exitPointerLock();
  T.el.classList.add('on');
  efcFoxTalkShow([T.hello]);
  if (EFC_FOX.figs[0]) efcFoxBubbleText(EFC_FOX.figs[0].bubble, '...');
  return true;
}
function efcFoxTalkClose(silent) {
  const T = EFC_FOX_TALK;
  if (!T.open) return;
  T.open = false; EFC_FOX.talking = false;
  T.mark?.remove(); T.el?.classList.remove('on'); T.el?.remove();
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  for (const k in KEYS) KEYS[k] = false;
  if (!silent && MATCH.state === 'playing' && PL.ent.alive) requestLock();
}
/* Keys stay in the dialogue while it is open: 1-5 pick, arrows and Tab move, Enter picks, Escape (or F again) ends the talk */
function efcFoxTalkKey(e) {
  const T = EFC_FOX_TALK; if (!T.open) return;
  const down = e.type === 'keydown', c = e.code;
  e.stopImmediatePropagation(); e.preventDefault();
  for (const k in KEYS) KEYS[k] = false;
  if (c === 'Tab') { efcLoyaTabWrap(T.el, e); return; }
  if (!down || e.repeat) return;
  const btns = [...T.el.querySelectorAll('.efc-fox-btn')], at = btns.indexOf(document.activeElement);
  const n = /^(Digit|Numpad)([1-9])$/.exec(c);
  if (n) { if (+n[2] <= btns.length) btns[+n[2] - 1].click(); }
  else if (c === 'Escape' || c === 'KeyF') efcFoxTalkClose();
  else if (c === 'ArrowDown' || c === 'ArrowUp') btns[(at + (c === 'ArrowDown' ? 1 : btns.length - 1)) % btns.length]?.focus({ preventScroll: true });
  else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') (btns[at] || btns[0])?.click();
}
addEventListener('keydown', efcFoxTalkKey, true);
addEventListener('keyup', efcFoxTalkKey, true);
efcOn('ui:panel', (open) => { if (open) efcFoxTalkClose(true); }); // the inventory (Tab) takes over
efcOn('match:left', () => efcFoxTalkClose(true));
/* The line under the crosshair for the range's people (efcRangeHoverSet): name and role; F talks to Kaiser Cat */
function efcFoxPrompt(it) {
  return (it.kind === 'npc' ? `<b>${esc(efcUseLabel())}</b><span>Talk to</span> ` : '') + `${esc(it.name)} <span>· ${esc(it.role)}</span>`;
}
