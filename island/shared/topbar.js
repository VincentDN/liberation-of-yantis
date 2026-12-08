// LoYa: the campaign's top bar in Claudov's main-menu look (Barlow Condensed capitals, grey lines, a flat green dot on hover),
// replacing Partisan's site bar (lambda mark, site pages, music player). Same call as Partisan's: mountTopBar({title}).
// Links go back to the game page (docs/loya/BRIDGE.md): the main menu, the shooting range and the workbench.
export function mountTopBar({title = ''} = {}) {
  const bar = document.createElement('nav');
  bar.className = 'pbar loya-bar overlay';
  bar.setAttribute('aria-label', 'Liberation of Yantis');
  const link = (label, href, cls = '') => `<a class="${cls}" href="${href}">${label}</a>`;
  bar.innerHTML =
    link('Main menu', 'index.html', 'brand') +
    `<span class="loya-title">${title ? 'Liberation of Yantis · ' + title : 'Liberation of Yantis'}</span>` +
    '<span class="spacer"></span>' +
    link('Shooting range', 'index.html#range') +
    link('Workbench', 'index.html#workbench');
  document.body.prepend(bar);
  return bar;
}
