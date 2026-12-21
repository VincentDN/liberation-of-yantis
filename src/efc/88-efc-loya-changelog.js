/* LoYa changelog (Vincent 9 Dec): one tap on the build number (title screen, top right) opens every version change since the restart,
   newest day first, in the main-menu look (no eyebrow text, no coloured edges). Seven quick taps still open the developer menu
   (56-efc-devmenu.js waits a moment before it treats a tap as a single one). Data: 88a-efc-loya-changelog-data.js, generated. */
function efcLoyaClDate(d) {
  const t = new Date(d + 'T12:00:00Z');
  return isNaN(t) ? d : t.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
function efcLoyaClHtml() {
  const days = typeof EFC_LOYA_CHANGELOG !== 'undefined' ? EFC_LOYA_CHANGELOG : [];
  if (!days.length) return '<p class="efc-cl-none">No changes recorded yet.</p>';
  return days.map((d) => `<section class="efc-cl-day"><h3>${esc(efcLoyaClDate(d.date))}</h3><ul>${d.items.map((it) =>
    `<li><span class="efc-cl-k">${esc(it.kind)} · ${esc(it.area)}</span><div><p class="efc-cl-t">${esc(it.title)}</p>${it.detail ? `<p class="efc-cl-d">${esc(it.detail)}</p>` : ''}</div></li>`).join('')}</ul></section>`).join('');
}
/* The keys stay in the window: the scroll keys move the list from wherever the focus is, instead of the menu lines behind it */
function efcLoyaClKey(e) {
  e.stopPropagation();
  const body = e.currentTarget.querySelector('.efc-cl-body'), page = body.clientHeight * 0.9;
  const by = { ArrowDown: 60, ArrowUp: -60, PageDown: page, PageUp: -page, Home: -body.scrollHeight, End: body.scrollHeight }[e.key];
  if (by) { e.preventDefault(); body.scrollTop += by; }
}
function efcLoyaChangelogOpen() {
  let dlg = document.getElementById('efcLoyaCl');
  if (!dlg) {
    dlg = document.createElement('dialog'); dlg.id = 'efcLoyaCl'; dlg.className = 'efc-cl'; dlg.setAttribute('aria-label', 'Changelog');
    dlg.innerHTML = '<header><h2>Changelog</h2><button type="button" class="efc-cl-x" aria-label="Close">Close</button></header><div class="efc-cl-body"></div>';
    document.body.appendChild(dlg);
    dlg.querySelector('.efc-cl-x').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', efcLoyaClKey);
  }
  const build = document.getElementById('efcBuild');
  dlg.querySelector('h2').textContent = 'Changelog' + (build && build.textContent ? ' · ' + build.textContent.trim().toLowerCase().replace(/^build\s*/, 'build ') : '');
  dlg.querySelector('.efc-cl-body').innerHTML = efcLoyaClHtml();
  if (!dlg.open) dlg.showModal();
  dlg.querySelector('.efc-cl-body').scrollTop = 0;
  if (typeof sfxUi === 'function') sfxUi('click');
}
