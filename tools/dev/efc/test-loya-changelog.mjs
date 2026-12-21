// LoYa changelog (src/efc/88-efc-loya-changelog.js, 88a-efc-loya-changelog-data.js): every day has a valid ISO date sorted newest
// first; every entry carries sha, handled kind ('New' or 'Fixed'), area, title and detail with no en or em dashes in player text;
// tapping the #efcBuild number opens the modal with one section per day and closes cleanly, with no page errors.
import assert from 'node:assert/strict';
import { openGame } from './harness.mjs';

const { browser, page, errors } = await openGame({ w: 480, h: 270, noMap: true, settings: { quality: 'low', map: 'claudov' } });
try {
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  const dataCheck = await page.evaluate(() => {
    const days = typeof EFC_LOYA_CHANGELOG !== 'undefined' ? EFC_LOYA_CHANGELOG : null;
    if (!Array.isArray(days) || !days.length) return { ok: false, reason: 'missing or empty EFC_LOYA_CHANGELOG' };
    const invalidDates = [], orderErrors = [], badItems = [], dashHits = [], kinds = new Set();
    let totalItems = 0;
    for (let i = 0; i < days.length; i++) {
      const d = days[i];
      const isoOk = typeof d.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.date)
        && new Date(d.date + 'T12:00:00Z').toISOString().slice(0, 10) === d.date;
      if (!isoOk) invalidDates.push(d.date);
      if (i > 0 && !(days[i - 1].date > d.date)) orderErrors.push([days[i - 1].date, d.date]);
      if (!Array.isArray(d.items) || !d.items.length) badItems.push({ date: d.date, err: 'empty items' });
      for (const it of d.items || []) {
        totalItems++;
        if (typeof it.kind === 'string') kinds.add(it.kind);
        const fieldsOk = typeof it.sha === 'string' && it.sha.length > 0
          && (it.kind === 'New' || it.kind === 'Fixed')
          && typeof it.area === 'string' && it.area.length > 0
          && typeof it.title === 'string' && it.title.length > 0
          && typeof it.detail === 'string';
        if (!fieldsOk) badItems.push({ date: d.date, sha: it.sha, keys: Object.keys(it), kind: it.kind });
        if (/[\u2013\u2014]/.test(it.title || '') || /[\u2013\u2014]/.test(it.detail || '')) {
          dashHits.push({ date: d.date, sha: it.sha, title: it.title, detail: it.detail });
        }
      }
    }
    return {
      ok: true,
      days: days.length,
      newest: days[0].date,
      oldest: days[days.length - 1].date,
      totalItems,
      kinds: [...kinds].sort(),
      invalidDates,
      orderErrors,
      badItems,
      dashHits,
      buildBtn: !!document.getElementById('efcBuild'),
    };
  });

  // (d) drive opening via the real build number tap (56-efc-devmenu.js waits 400 ms before opening changelog)
  assert.equal(dataCheck.ok, true, dataCheck.reason || 'changelog data loaded');
  assert.equal(dataCheck.buildBtn, true, '#efcBuild button exists');
  await page.evaluate(() => document.getElementById('efcBuild').click());
  await page.waitForFunction(() => !!document.getElementById('efcLoyaCl')?.open, null, { timeout: 30000, polling: 50 });

  const opened = await page.evaluate(() => {
    const dlg = document.getElementById('efcLoyaCl');
    return {
      open: !!dlg?.open,
      heading: dlg?.querySelector('h2')?.textContent || '',
      dayBlocks: dlg?.querySelectorAll('.efc-cl-day').length || 0,
      renderedItems: dlg?.querySelectorAll('.efc-cl-day li').length || 0,
    };
  });
  await page.evaluate(() => document.querySelector('#efcLoyaCl .efc-cl-x').click());
  const closed = await page.evaluate(() => ({ open: !!document.getElementById('efcLoyaCl')?.open }));

  const summary = { dataCheck, opened, closed };
  console.log(JSON.stringify(summary));

  assert.deepEqual(dataCheck.invalidDates, [], 'every day has a valid ISO date');
  assert.deepEqual(dataCheck.orderErrors, [], 'days are strictly newest first');
  assert.deepEqual(dataCheck.badItems, [], 'every entry has sha, kind (New/Fixed), area, title and detail');
  assert.deepEqual(dataCheck.dashHits, [], 'no title or detail contains an en or em dash');
  assert.equal(opened.open, true, 'single tap on build number opens #efcLoyaCl dialog');
  assert.ok(opened.heading.startsWith('Changelog'), 'modal heading starts with Changelog');
  assert.equal(opened.dayBlocks, dataCheck.days, 'one day block per day in modal');
  assert.equal(opened.renderedItems, dataCheck.totalItems, 'all changelog entries rendered in modal');
  assert.equal(closed.open, false, 'close button closes #efcLoyaCl dialog');
  assert.deepEqual(errors, []);
  console.log('test-loya-changelog: ok');
} finally { await browser.close(); }
