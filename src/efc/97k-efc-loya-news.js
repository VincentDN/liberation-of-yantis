/* LoYa W12: what you decode is news at home (22 Dec 2026). The island sends the operation true things its Occupiers would say to each other
   (op.news: [{ id, text }], island/loya/homecoming.js: where a convoy is driving, where a hunting party searches). Now and then one goes out on the
   enemy net like any other call ('radio:intercept', 50-efc-ui-radio.js), in Imperial. Listen (hold 1) until all of it reads, and get out
   alive: the result gains { heard: [id] }, and the island puts it in the field log and on the map.
   A call nobody decoded is said again later, EFC_NEWS.say times in all. Once their radio set is destroyed (96d) nothing more is said: a
   silent net costs you the news. With captions off there is nothing to read, so no news either. Quick raids have none. */
const EFC_NEWS = { list: [], heard: [], next: Infinity, line: null, first: 60, gap: 110, say: 4 }; // s into the raid, s between calls, times each

function efcNewsBegin() {
  const N = EFC_NEWS, op = EFC_LOYA_RAID.op, ok = op && !op.quick && !op.loadout && !MATCH.online && !efcCall('intro:active') && Array.isArray(op.news);
  Object.assign(N, { list: [], heard: [], line: null, next: Infinity });
  if (!ok) return;
  N.list = op.news.filter((n) => n && typeof n.id === 'string' && typeof n.text === 'string').slice(0, 3).map((n) => ({ id: n.id, text: n.text.slice(0, 120), said: 0 }));
  if (N.list.length) N.next = MATCH.time + N.first;
}
function efcNewsTick() {
  const N = EFC_NEWS; if (!N.list.length || !efcRaidLive()) return;
  if (N.line && N.line.y.done) {
    const id = N.line.id; N.line = null;
    if (!N.heard.includes(id)) { N.heard.push(id); hudMsg('News for the band. Get it home', 'ally', 4); efcEmit('news:heard', id); }
  }
  if (MATCH.time < N.next) return;
  N.next = MATCH.time + N.gap;
  const set = efcCall('radio:set'); if (set && set.down) { N.next = Infinity; return; }
  if (EFC_RADIO_UI.lines.length) { N.next = MATCH.time + 8; return; } // someone is talking: wait for a quiet net
  const n = N.list.filter((q) => !N.heard.includes(q.id) && q.said < N.say).sort((a, b) => a.said - b.said)[0];
  if (!n) { N.next = Infinity; return; }
  n.said++; efcEmit('radio:intercept', { text: n.text, secs: 0 });
  const L = EFC_RADIO_UI.lines, last = L[L.length - 1]; N.line = last && last.y.text.join('') === n.text ? { id: n.id, y: last.y } : null;
}
efcOn('raid:begin', efcNewsBegin);
efcOn('tick', efcNewsTick);
efcOn('match:left', () => Object.assign(EFC_NEWS, { list: [], heard: [], line: null, next: Infinity }));

const efcNewsResultBase = efcLoyaResultOf;
// eslint-disable-next-line no-global-assign
efcLoyaResultOf = function (S) { const r = efcNewsResultBase(S); if (EFC_NEWS.heard.length && r.outcome === 'extracted') r.heard = EFC_NEWS.heard.slice(); return r; };
efcOn('raid:over', () => {
  const r = EFC_LOYA_RAID.result, box = typeof $ === 'function' && $('efcSumStats');
  if (r && r.heard && box) box.insertAdjacentHTML('beforeend', `<div class="st"><span>News for the band</span><b>${r.heard.length}</b></div>`);
});
