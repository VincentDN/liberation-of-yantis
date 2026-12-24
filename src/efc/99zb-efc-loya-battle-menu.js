/* LoYa: the large battles (99z) in the developer menu (56, seven taps on the build number): a size, then one button a battle, which starts it. The
   menu opens here again when a battle is over. Not in the public slice. */
const EFC_BATTLE_MENU = { size: 'large', box: null };
function efcBattleMenuDraw() {
  const M = EFC_BATTLE_MENU, all = (S) => 5 + S.more + S.foes;
  M.box.innerHTML = `<h3>Large battles</h3><p>Test fights with everything the late game has. Your campaign, stash and experience are not touched.</p>
    <div class="efc-bat-size" role="radiogroup" aria-label="Size">${Object.entries(EFC_BATTLE_SIZES).filter(([, S]) => !S.core2 || EFC_CORE2.on).map(([id, S]) => `<button type="button" role="radio" data-size="${id}" aria-checked="${id === M.size}"${id === M.size ? ' autofocus' : ''}>${S.name}<small>${5 + S.more} rebels, ${S.foes} Occupiers at once, ${S.men} in all</small></button>`).join('')}</div>
    <div class="efc-bat-list">${EFC_BATTLES.map((B) => `<button type="button" data-battle="${B.id}"><b>${esc(B.name)}</b><small>${esc(B.line)}</small></button>`).join('')}</div>`;
  M.box.dataset.men = String(all(EFC_BATTLE_SIZES[M.size]));
}
function efcBattleMenuOpen() { efcBattleMenuDraw(); const d = $('efcDevMenu'); if (!d.open) d.showModal(); d.scrollTop = 0; const b = EFC_BATTLE_MENU.box.querySelector('[data-battle]'); if (b) b.focus({ preventScroll: true }); }
if (!EFC_SLICE) {
  efcOn('ui:init', () => {
    const M = EFC_BATTLE_MENU, form = $('efcDevMenu').querySelector('form'), st = document.createElement('style');
    st.textContent = `
#efcDevMenu:has(#efcBattles) { width: min(560px, 92vw); }
#efcBattles { display: grid; gap: 12px; }
#efcBattles :is(h3, p) { margin: 0; }
#efcBattles button { background: none; border: 0; padding: 7px 0; color: #b9b8b0; font: 600 20px/1.2 var(--hud, sans-serif); text-align: left; cursor: pointer; }
#efcBattles button small { display: block; font: 400 15px/1.35 inherit; font-size: 15px; font-weight: 400; color: #a3a29a; }
#efcBattles button::before { content: ''; float: left; width: 9px; height: 9px; margin: 7px 10px 0 0; border-radius: 50%; background: transparent; }
#efcBattles button:is(:hover, :focus-visible, [aria-checked="true"]) { color: #fff; }
#efcBattles :is([data-battle]:is(:hover, :focus-visible), [aria-checked="true"])::before { background: #1a6b5e; }
#efcBattles .efc-bat-list button small { margin-left: 19px; }
.efc-bat-size { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 8px; }
.efc-bat-size button small { margin-left: 19px; }`;
    document.head.append(st);
    M.box = document.createElement('div'); M.box.id = 'efcBattles'; form.insertBefore(M.box, form.querySelector('p')); efcBattleMenuDraw();
    M.box.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.size) { M.size = b.dataset.size; efcBattleMenuDraw(); M.box.querySelector(`[data-size="${M.size}"]`).focus(); return; }
      $('efcDevMenu').close(); efcBattleStart(b.dataset.battle, M.size);
    });
    M.box.addEventListener('keydown', (e) => { // the arrows move between the lines, as on the menus
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.code]; if (!d) return;
      const L = [...M.box.querySelectorAll('button')], i = L.indexOf(document.activeElement); e.preventDefault(); e.stopPropagation(); L[(i + d + L.length) % L.length].focus();
    });
  });
  efcOn('battle:left', () => setTimeout(() => { if (MATCH.state === 'menu' && !UI.busy) { if (UI.screen !== 'main') uiOpen('main', []); efcBattleMenuOpen(); } }, 0));
}
