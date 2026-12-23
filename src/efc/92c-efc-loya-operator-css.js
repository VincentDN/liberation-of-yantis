/* LoYa operator screen styles, in Claudov's main-menu look (shell.html "title and main menu"): Inter capitals, grey lines that turn white
   with the flat green dot on hover or focus; no eyebrow text, no coloured edge stripes, no glow. The page takes the preview's backdrop
   colour (VW_BG) so the rebel stands in one continuous space. */
(function efcLoyaOpCss() {
  if (typeof document === 'undefined' || document.getElementById('efcLoyaOpCss')) return;
  const st = document.createElement('style'); st.id = 'efcLoyaOpCss';
  st.textContent = `
#scr-loyaop { padding: 0; background: #181b14; }
#ui[data-screen="loyaop"] .ui-shade { background: none; }
.efc-lo { --lo-ext: calc(clamp(12px, 2vw, 40px) + clamp(250px, 24vw, 440px) * .75); position: absolute; inset: 0; max-width: 2300px; margin: 0 auto; display: grid; grid-template-columns: clamp(250px, 24vw, 440px) minmax(0, 1fr) clamp(290px, 28vw, 560px); gap: clamp(12px, 2vw, 40px);
  padding: clamp(24px, 5vh, 72px) clamp(24px, 4vw, 96px); box-sizing: border-box; }
.efc-lo-left { display: flex; flex-direction: column; justify-content: center; gap: clamp(18px, 4vh, 48px); min-width: 0; z-index: 1; }
.efc-lo-card h2 { margin: 0 0 14px; font: 700 clamp(26px, 4.2vh, 46px)/1.02 var(--display); letter-spacing: .02em; text-transform: uppercase; color: var(--paper);
  text-shadow: 0 2px 14px rgba(0,0,0,.5); }
.efc-lo-card dl { display: grid; grid-template-columns: auto 1fr; gap: 6px 18px; margin: 0; font: 500 clamp(14px, 1.8vh, 18px)/1.3 var(--display); }
.efc-lo-card dt { color: rgba(242,238,227,.45); }
.efc-lo-card dd { margin: 0; color: rgba(242,238,227,.86); }
.efc-lo-acts { display: flex; flex-direction: column; }
.efc-lo-btn { position: relative; display: block; width: 100%; padding: 9px 24px 9px 26px; border: 0; background: none; box-shadow: none; text-align: left; cursor: pointer; }
.efc-lo-btn b { white-space: nowrap; font: 600 clamp(17px, 2.15vh, 23px)/1.2 var(--display); letter-spacing: .08em; text-transform: uppercase; color: rgba(242,238,227,.5);
  text-shadow: 0 1px 12px rgba(0,0,0,.7); transition: color .2s ease; }
.efc-lo-btn::after { content: ""; position: absolute; left: 3px; top: 50%; width: 8px; height: 8px; margin-top: -4px; border-radius: 50%; background: #1a6b5e;
  opacity: 0; transform: scale(.3); transition: opacity .2s ease, transform .25s cubic-bezier(.3, 1.4, .5, 1); }
.efc-lo-btn:hover b, .efc-lo-btn:focus-visible b, .kbnav .efc-lo-btn:focus b, .padnav .efc-lo-btn:focus b { color: var(--paper); }
.efc-lo-btn:hover::after, .efc-lo-btn:focus-visible::after, .kbnav .efc-lo-btn:focus::after, .padnav .efc-lo-btn:focus::after { opacity: 1; transform: none; }
.efc-lo-btn, .efc-lo-btn:hover, .efc-lo-btn:focus, .efc-lo-btn:active { outline: none; border: 0; background: none; box-shadow: none; }
.efc-lo-row { display: grid; grid-template-columns: 7.5em 2em minmax(0, 1fr) 2em; align-items: center; }
.efc-lo-row > span { font: 500 clamp(13px, 1.7vh, 16px)/1 var(--display); letter-spacing: .08em; text-transform: uppercase; color: rgba(242,238,227,.45); }
.efc-lo-row .efc-lo-val { min-width: 0; padding-left: 18px; padding-right: 8px; }
.efc-lo-row .efc-lo-val::after { left: 2px; }
.efc-lo-row .efc-lo-val b { display: block; font: 600 clamp(15px, 1.95vh, 20px)/1.15 'Barlow Condensed', var(--display); letter-spacing: .04em; white-space: normal; overflow-wrap: break-word; }
.efc-lo-origin { position: absolute; left: 0; right: 0; bottom: clamp(8px, 3vh, 40px); margin: 0 auto; max-width: 34em; z-index: 1; pointer-events: none; text-align: center;
  font: 400 clamp(14px, 1.8vh, 19px)/1.35 var(--display); color: rgba(242,238,227,.78); text-shadow: 0 1px 3px rgba(0,0,0,.9), 0 0 14px rgba(0,0,0,.8); }
.efc-lo-origin:empty { display: none; }
.efc-lo-step { position: relative; border: 0; background: none; color: rgba(242,238,227,.5); font: 600 clamp(20px, 2.6vh, 28px)/1 var(--display); cursor: pointer; padding: 4px; }
.efc-lo-step:hover, .efc-lo-step:focus-visible, .kbnav .efc-lo-step:focus, .padnav .efc-lo-step:focus { color: var(--paper); outline: none; box-shadow: none; }
.efc-lo-step:focus-visible::after, .kbnav .efc-lo-step:focus::after, .padnav .efc-lo-step:focus::after { content: ""; position: absolute; left: 50%; bottom: -5px; width: 6px; height: 6px; margin-left: -3px; border-radius: 50%; background: #1a6b5e; }
.efc-lo-model { position: relative; min-width: 0; }
.efc-lo-model canvas { position: absolute; top: 0; height: 100%; left: calc(-1 * var(--lo-ext)); width: calc(100% + 2 * var(--lo-ext)); cursor: grab;
  -webkit-mask-image: linear-gradient(to bottom, #000 90%, transparent), linear-gradient(to right, transparent, #000 4%, #000 96%, transparent);
  -webkit-mask-composite: source-in; mask-image: linear-gradient(to bottom, #000 90%, transparent), linear-gradient(to right, transparent, #000 4%, #000 96%, transparent);
  mask-composite: intersect; }
/* the engine's arrow-key and gamepad ring (shell.html, .kbnav and .padnav :focus) is not drawn here: the line and the dot below say it */
.efc-lo-model canvas:focus-visible, .kbnav .efc-lo-model canvas:focus, .padnav .efc-lo-model canvas:focus { outline: none; box-shadow: none; }
.kbnav #efcLoKit .efc-it:focus, .padnav #efcLoKit .efc-it:focus { box-shadow: none; }
:is(.efc-lo-model:has(canvas:focus-visible), .kbnav .efc-lo-model:has(canvas:focus), .padnav .efc-lo-model:has(canvas:focus))::after { content: ""; position: absolute; left: 0; right: 0; bottom: 6px; height: 1px; background: rgba(242,238,227,.35); pointer-events: none; }
:is(.efc-lo-model:has(canvas:focus-visible), .kbnav .efc-lo-model:has(canvas:focus), .padnav .efc-lo-model:has(canvas:focus))::before { content: ""; position: absolute; z-index: 1; left: 50%; bottom: 2px; width: 8px; height: 8px; margin-left: -4px; border-radius: 50%; background: #1a6b5e; pointer-events: none; }
.efc-lo-right { display: flex; flex-direction: column; justify-content: center; min-width: 0; z-index: 1; }
.efc-lo-right h3 { margin: 0 0 10px; font: 600 clamp(17px, 2.15vh, 23px)/1.2 var(--display); letter-spacing: .08em; text-transform: uppercase; color: rgba(242,238,227,.86); }
.efc-lo-right .efc-list { overflow: auto; max-height: 72vh; }
.efc-lo-right .efc-it.efc-thr.noslot { grid-template-columns: 64px minmax(0, 1fr) 2.4em 3.8em 4.2em; }
.efc-lo-right .efc-it.noslot > .nm { white-space: normal; line-height: 1.2; } /* a long name takes a second line */
.efc-lo-right .efc-it.efc-thr.noslot .efc-th.gun { width: 64px; height: 24px; }
@media (max-width: 1440px) { .efc-lo-right .efc-it.efc-thr:not(.noslot) { grid-template-columns: 120px minmax(0, 1fr) auto; } .efc-lo-right .efc-th.slot { width: 120px; height: 46px; } }
/* resolution sweep (16 Dec): the loadout list's rows are fixed-pixel Claudov rows, tiny at 1440 high: scale the whole column there */
@media (min-height: 1200px) and (min-width: 1800px) { .efc-lo-right { zoom: 1.3; } .efc-lo-right .efc-list { max-height: calc(72vh / 1.3); } }
/* the eight look rows on one line each where the window is low or narrow */
@media (max-height: 860px), (max-width: 1500px) {
  .efc-lo-row { width: max(100%, 292px); grid-template-columns: 82px 20px minmax(0, 1fr) 20px; }
  .efc-lo-row > span { font: 500 14px/1 'Barlow Condensed', var(--display); letter-spacing: .05em; white-space: nowrap; }
  .efc-lo-row .efc-lo-val { padding: 6px 4px 6px 16px; }
  .efc-lo-row .efc-lo-val b { display: block; font: 600 15px/1.2 'Barlow Condensed', var(--display); letter-spacing: .03em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
}
@media (prefers-reduced-motion: reduce) { .efc-lo-btn b, .efc-lo-btn::after { transition: none; } }`;
  document.head.appendChild(st);
})();
