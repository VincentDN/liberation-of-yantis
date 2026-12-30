// LoYa G52: screen reader accessible names on the island page.
// Opens representative panels from island-screens.mjs and fails on:
// 1. A visible button, link, form field or summary without an accessible name.
// 2. A visible dialog, alertdialog or aria-modal panel without an accessible name.
// 3. Two distinct visible controls in one panel with the same accessible name (unless identical action/href).
// 4. A visible non-decorative <img> or meaningful <svg> without accessible text.
// Usage: python3 build.py; node tools/dev/island/test-island-names.mjs [dist]
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { KEY, first, late, report, geared, free, savesFull, defeated, largeBattle, armed } from './island-saves.mjs';
import { serve } from '../efc/loya-screens-lib.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(process.argv[2] || 'dist');

const band = (sel = '') => async (p) => {
  await p.keyboard.press('p');
  await p.waitForSelector('.band-panel:not([hidden])');
  if (sel) await p.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: 'start' }), sel);
};
const kit = (id, gear = []) => async (p) => {
  await band('')(p);
  await p.click(`.kit-open[data-id=${id}]`);
  await p.waitForSelector('#raid-gear');
  for (const g of gear) await p.click(`[data-gear="${g}"]`);
};
const meet = (p) => p.waitForSelector('.encounter:not([hidden])', { timeout: 60000 });
const meetAt = (id) => async (p) => {
  await p.evaluate(async (id) => {
    const C = await import('pp/shared/campaign/contacts.js'), c = PARP_MAP.travel.campaign;
    PARP_MAP.campaign.showEncounter({ id, source: C.sourceFor(c, id), at: { x: PARP_MAP.travel.party.x, z: PARP_MAP.travel.party.z } });
  }, id);
  await meet(p);
};

const CASES = [
  ['first-morning', first, null, ''],
  ['late-war', late, null, ''],
  ['journal-open', late, (p) => p.evaluate(() => { document.querySelector('#command-journal')?.click(); for (const d of document.querySelectorAll('.campaign-help, .legend')) d.open = true; }), ''],
  ['raid-report', report, (p) => p.waitForSelector('#raid-report'), ''],
  ['band', late, band(''), ''],
  ['band-village', late, band('#village-services'), ''],
  ['village-talk', late, async (p) => { await band('#village-services')(p); await p.evaluate(() => document.querySelector('#village-talk').click()); await p.waitForSelector('.village-dialogue'); }, ''],
  ['kit-gear', geared, kit('mila', ['gun:ak74m', 'body:plates', 'head:helmet', 'sight:scope', 'muzzle:suppressor']), ''],
  ['enc-town', () => late('agia-marina', 3), meet, ''],
  ['enc-large', largeBattle, meet, ''],
  ['enc-resolved', armed, async (p) => { await meetAt('orion-patrol')(p); await p.evaluate(() => document.querySelector('#enc-auto').click()); await p.waitForSelector('#enc-report-close'); }, ''],
  ['saves-full', savesFull, band('#saves-title'), ''],
  ['ask-back', savesFull, async (p) => { await band('#saves-title')(p); await p.evaluate(() => document.querySelector('.save-back').click()); await p.waitForSelector('.save-rescue'); }, ''],
  ['ask-new', late, null, '#start-over'],
  ['defeat', defeated, (p) => p.waitForSelector('.save-rescue'), ''],
  ['last-shot', () => free(6), async (p) => { await p.waitForSelector('.loya-end[data-at="names"]'); await p.keyboard.press('Escape'); await p.waitForSelector('.loya-end[data-ready]', { timeout: 120000 }); }, '#end'],
];

const AUDIT_NAMES = () => {
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const vis = (el) => {
    if (!el || el.closest('[hidden], [aria-hidden="true"]')) return false;
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || +st.opacity === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const labelledBy = (el) => {
    const ids = norm(el.getAttribute('aria-labelledby'));
    if (!ids) return '';
    return norm(ids.split(' ').map((id) => document.getElementById(id)?.textContent || '').join(' '));
  };
  const accName = (el) => {
    const lby = labelledBy(el);
    if (lby) return lby;
    const al = norm(el.getAttribute('aria-label'));
    if (al) return al;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
      if (el.id) {
        const lab = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (lab) return norm(lab.textContent);
      }
      const wrap = el.closest('label');
      if (wrap) {
        const clone = wrap.cloneNode(true);
        clone.querySelectorAll('input, select, textarea').forEach((n) => n.remove());
        const t = norm(clone.textContent);
        if (t) return t;
      }
      const ph = norm(el.getAttribute('placeholder'));
      if (ph) return ph;
      const ti = norm(el.getAttribute('title'));
      if (ti) return ti;
      return '';
    }
    const parts = [];
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      if (n.nodeType === 3) {
        if (!n.parentElement?.closest('[aria-hidden="true"], [hidden]')) parts.push(n.textContent);
      } else if (n.tagName === 'IMG' && !n.closest('[aria-hidden="true"], [hidden]')) {
        parts.push(n.getAttribute('alt') || '');
      }
    }
    return norm(parts.join(' ')) || norm(el.getAttribute('title'));
  };

  const issues = [];
  const modals = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"], [aria-modal="true"]')].filter(vis);
  const topModal = modals.length ? modals[modals.length - 1] : null;
  // Also allow checking full-page overlays like .loya-end
  const scope = topModal || ([...document.querySelectorAll('.loya-end')].filter(vis).pop()) || document.body;

  // 1. Check all visible dialogs for accessible names
  for (const d of modals) {
    const name = labelledBy(d) || norm(d.getAttribute('aria-label'));
    if (!name) issues.push({ kind: 'dialog', el: d.className || d.id || d.tagName, detail: 'missing aria-label or valid aria-labelledby' });
  }

  // 2. Check visible controls inside scope
  const controls = [...scope.querySelectorAll('button, a[href], input, select, textarea, summary')].filter((el) => {
    if (!vis(el)) return false;
    if (el.tagName === 'SUMMARY') return true;
    const det = el.closest('details');
    if (det && !det.open && !el.closest('summary')) return false;
    return true;
  });
  const byName = new Map();
  for (const el of controls) {
    const name = accName(el);
    const desc = `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className ? '.' + String(el.className).trim().replace(/\s+/g, '.') : ''}`;
    if (!name) {
      issues.push({ kind: 'unnamed', el: desc, detail: 'control has no accessible name' });
      continue;
    }
    // Group controls by their panel/landmark (when no modal is open, separate landmarks are separate panels)
    const panel = el.closest('[role="dialog"], [role="alertdialog"], [aria-modal="true"], .loya-end, #raid-report, .command-panel, .campaign-reports, .timebar, .loya-bar') || document.body;
    const key = name.toLowerCase();
    const bucket = `${panel.id || panel.className || panel.tagName}::${key}`;
    const sig = el.tagName === 'A'
      ? `a:${el.getAttribute('href')}`
      : `${el.tagName}:${el.dataset.id || ''}:${el.dataset.gear || ''}:${el.dataset.speed || ''}:${el.name || ''}:${el.value || ''}:${el.onclick ? el.onclick.toString().slice(0, 80) : ''}`;
    if (!byName.has(bucket)) byName.set(bucket, []);
    byName.get(bucket).push({ desc, name, sig, el });
  }

  // 3. Check duplicate accessible names inside the same panel
  for (const [, list] of byName) {
    if (list.length < 2) continue;
    // Allow identical links pointing to the same href, or identical radio inputs belonging to same name with distinct labels? Wait: flag identical name on distinct controls!
    const hrefs = list.every((x) => x.el.tagName === 'A') ? new Set(list.map((x) => x.el.getAttribute('href'))) : null;
    if (hrefs && hrefs.size === 1) continue;
    // Allow distinct checkboxes/controls only if they have distinct accessible names; identical names are flagged.
    issues.push({
      kind: 'dup-name',
      el: list.map((x) => x.desc).join(', '),
      detail: `duplicate accessible name "${list[0].name}" (${list.length} controls)`,
    });
  }

  // 4. Check visible images and SVGs for missing text when carrying meaning
  for (const img of scope.querySelectorAll('img')) {
    if (!vis(img)) continue;
    const role = img.getAttribute('role');
    const alt = img.getAttribute('alt');
    if (alt === '' || role === 'presentation' || role === 'none') continue;
    if (!norm(alt) && !norm(img.getAttribute('aria-label')) && !labelledBy(img)) {
      issues.push({ kind: 'img', el: img.getAttribute('src') || 'img', detail: 'visible image missing alt/aria-label' });
    }
  }
  for (const svg of scope.querySelectorAll('svg')) {
    if (!vis(svg)) continue;
    const role = svg.getAttribute('role');
    if (role === 'presentation' || role === 'none') continue;
    const title = norm(svg.querySelector('title')?.textContent);
    if (!title && !norm(svg.getAttribute('aria-label')) && !labelledBy(svg)) {
      issues.push({ kind: 'svg', el: svg.className?.baseVal || svg.id || 'svg', detail: 'visible svg missing title/aria-label' });
    }
  }

  return issues;
};

const srv = await serve(root);
const browser = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const allIssues = [];
const errors = [];
try {
  for (const [name, make, setUp, hash] of CASES) {
    const made = make(), { save, result, raw } = made.save || made.raw ? made : { save: made };
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(60000);
    page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
    await page.addInitScript(([k, c, r, raw]) => {
      if (sessionStorage.getItem('in')) return;
      sessionStorage.setItem('in', '1');
      for (const [q, v] of Object.entries(raw || { [k]: JSON.stringify(c) })) localStorage.setItem(q, v);
      if (r) localStorage.setItem('loya-result', JSON.stringify(r));
    }, [KEY, save || null, result || null, raw || null]);
    await page.goto(`${srv.url}/island.html${hash}`, { timeout: 90000 });
    if (name === 'ask-new' || name === 'defeat') await page.waitForSelector('.save-rescue');
    else await page.waitForFunction(() => window.PARP_MAP?.campaign && document.querySelector('#loading').hidden, null, { timeout: 90000 });
    if (setUp) await setUp(page);
    await page.waitForTimeout(200);
    const issues = await page.evaluate(AUDIT_NAMES);
    if (issues.length) {
      console.log(`FAIL ${name}:`);
      for (const it of issues) console.log(`  [${it.kind}] ${it.el}: ${it.detail}`);
      allIssues.push(...issues.map((it) => ({ screen: name, ...it })));
    } else {
      console.log(`ok   ${name}`);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  srv.close();
}

assert.deepEqual(errors, [], `page errors: ${errors.join('; ')}`);
assert.equal(allIssues.length, 0, `${allIssues.length} accessible-name issue(s) found`);
console.log('island accessible names: ok');
