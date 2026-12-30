// LoYa: why pictures come late on a real PC. Reads what real-gpu.mjs left with TRACE=1 and says for every late picture where its time went.
// node late-why.mjs <folder> [late, ms = 16.7]
// A picture runs from the start of our frame to the start of the next. On the page's thread that time is: our own code, waiting inside our code for the graphics process, memory cleanup, the browser's
// own work (style, layout, painting, handing over), or nothing at all while the page waits for its turn. "taken away": the thread wanted to run and did not (wall time less processor time, of parts that
// call no graphics): other programs, or Chrome's own threads, had the core. Each late picture is put down to what it had most of beyond the ordinary picture.
import fs from 'node:fs'; import path from 'node:path';
const dir = process.argv[2], LATE = +(process.argv[3] || 16.7), base = fs.readdirSync(dir).filter((f) => f.endsWith('-trace.json')).map((f) => f.replace('-trace.json', ''));
const mid = (l) => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; }, f1 = (v) => +v.toFixed(1), sum = (l) => l.reduce((a, b) => a + b, 0);
/* One event a line, so a file larger than a string may be is read as well */
function* events(file) {
  const fd = fs.openSync(file, 'r'), buf = Buffer.alloc(1 << 24); let rest = Buffer.alloc(0), n, depth = 0, str = false, esc = false, from = -1, at = 0, all = rest, inside = false;
  while ((n = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
    all = Buffer.concat([rest, buf.subarray(0, n)]); at = rest.length;
    for (let i = at; i < all.length; i++) {
      const c = all[i];
      if (!inside) { if (c === 91) inside = true; continue; } // [ of traceEvents
      if (str) { if (esc) esc = false; else if (c === 92) esc = true; else if (c === 34) str = false; continue; }
      if (c === 34) str = true; else if (c === 123) { if (depth++ === 0) from = i; } else if (c === 125) { if (--depth === 0) { yield JSON.parse(all.toString('utf8', from, i + 1)); from = -1; } } else if (c === 93 && depth === 0) { fs.closeSync(fd); return; }
    }
    rest = from >= 0 ? Buffer.from(all.subarray(from)) : Buffer.alloc(0); if (from >= 0) from = 0;
  }
  fs.closeSync(fd);
}
/* Time covered by a list of [from, to] inside [a, b] */
function cover(l, a, b) {
  let lo = 0, hi = l.length; while (lo < hi) { const m = (lo + hi) >> 1; if (l[m][1] <= a) lo = m + 1; else hi = m; }
  let t = 0; for (let i = lo; i < l.length && l[i][0] < b; i++) t += Math.min(b, l[i][1]) - Math.max(a, l[i][0]); return t;
}
const union = (l) => { l.sort((a, b) => a[0] - b[0]); const o = []; for (const [a, b] of l) if (o.length && a <= o[o.length - 1][1]) o[o.length - 1][1] = Math.max(o[o.length - 1][1], b); else o.push([a, b]); return o; };
for (const name of base) {
  const { pic, steps, seen, cores } = JSON.parse(fs.readFileSync(path.join(dir, name + '-pics.json'), 'utf8')), marks = [], by = new Map(), names = new Map(), procs = new Map(), prof = new Map(); let page = null;
  const th = (e) => { const k = e.pid + ':' + e.tid; let t = by.get(k); if (!t) by.set(k, t = { task: [], js: [], gc: [], web: [], gpu: [], kinds: new Map(), count: new Map() }); return t; };
  const WEB = /^(Layout|UpdateLayoutTree|RecalculateStyles|PrePaint|Paint|Layerize|Commit|UpdateLayer|CompositeLayers|HitTest|EventDispatch|IntersectionObserverController::computeIntersections|ParseHTML|XHR|Decode Image|TimerFire|ResourceReceived.*)$/;
  for (const e of events(path.join(dir, name + '-trace.json'))) {
    if (e.ph === 'M') { if (e.name === 'thread_name') names.set(e.pid + ':' + e.tid, e.args.name); if (e.name === 'process_name') procs.set(e.pid, e.args.name); continue; }
    if (e.name === 'efcpic') { marks.push(e.ts); page = e.pid + ':' + e.tid; continue; }
    if (e.name === 'Profile' || e.name === 'ProfileChunk') { const k = e.pid + ':' + e.id; if (!prof.has(k)) prof.set(k, { t: 0, nodes: new Map(), s: [], tid: null }); const P = prof.get(k), d = e.args.data || {}; if (e.name === 'Profile') { P.t = d.startTime; P.tid = e.pid + ':' + e.tid; }
      for (const n of d.cpuProfile?.nodes || []) P.nodes.set(n.id, { f: n.callFrame.functionName || '(anon)', u: (n.callFrame.url || '').split('/').pop().split('.')[0], l: n.callFrame.lineNumber, p: n.parent }); const S = d.cpuProfile?.samples || [], D = d.timeDeltas || []; S.forEach((id, i) => { P.t += D[i] || 0; P.s.push([P.t, id]); }); continue; }
    if (e.ph !== 'X' || !e.dur) continue; const t = th(e), s = [e.ts, e.ts + e.dur];
    if (/RunTask$|::RunTask/.test(e.name)) t.task.push([...s, e.tdur ?? null]);
    else if (e.name === 'FireAnimationFrame') t.js.push([...s, e.tdur ?? null]);
    else if (/^(MinorGC|MajorGC|V8\.GC_(SCAVENGER|MARK_COMPACTOR|MC_|MINOR|FINALIZE|INCREMENTAL).*)/.test(e.name)) { t.gc.push(s); t.kinds.set(e.name, Math.max(t.kinds.get(e.name) || 0, e.dur)); t.count.set(e.name, (t.count.get(e.name) || 0) + 1); }
    else if (e.name === 'GPUTask') t.gpu.push(s); else if (WEB.test(e.name)) t.web.push([...s, e.name]);
  }
  if (!marks.length) { console.log(name, 'no pictures in the recording'); continue; }
  marks.sort((a, b) => a - b); const M = by.get(page), js = union(M.js.map(([a, b]) => [a, b])), gc = union(M.gc), task = union(M.task.map(([a, b]) => [a, b])), jsT = M.js.sort((a, b) => a[0] - b[0]);
  const gpuProc = [...names].find(([, n]) => n === 'CrGpuMain')?.[0], G = gpuProc && by.get(gpuProc), gpuBusy = G ? union([...G.gpu, ...G.task.map(([a, b]) => [a, b])]) : [];
  const P = [...prof.values()].filter((x) => x.tid?.split(':')[0] === page.split(':')[0]).sort((a, b) => b.s.length - a.s.length)[0]; if (P) P.s.sort((a, b) => a[0] - b[0]);
  const GL = /^(drawElements|drawArrays|drawElementsInstanced|drawArraysInstanced|multiDraw\w*|bufferData|bufferSubData|tex(Sub)?Image[23]D|texStorage2D|getQueryParameter|getProgramParameter|clientWaitSync|readPixels|finish|flush|blitFramebuffer|clear|uniform\w*|useProgram|bind\w+|getParameter|getError|fenceSync|getSyncParameter|isContextLost|beginQuery|endQuery)$/;
  let si = 0; const L = [];
  for (let i = 0; i < marks.length - 1; i++) {
    const a = marks[i], b = marks[i + 1], all = (b - a) / 1000, ours = cover(js, a, b) / 1000, clean = cover(gc, a, b) / 1000, cleanIn = cover(gc, a, Math.min(b, a + ours * 1000)) / 1000, busy = cover(task, a, b) / 1000, fn = new Map(); let glms = 0;
    if (P) { while (si < P.s.length && P.s[si][0] < a) si++; for (let k = si; k + 1 < P.s.length && P.s[k][0] < b; k++) { const d = Math.min(P.s[k + 1][0], b) - P.s[k][0], n = P.nodes.get(P.s[k][1]); if (!n || /^\((idle|program|root|garbage collector)\)$/.test(n.f)) continue; if (GL.test(n.f)) glms += d / 1000; let q = n; const key = n.f + (n.u ? ' ' + n.u + ':' + (n.l + 1) : ''); fn.set(key, (fn.get(key) || 0) + d / 1000); void q; } }
    const own = jsT.find((x) => x[0] <= a && x[1] >= a), cpu = own && own[2] !== null ? own[2] / 1000 : null, lost = cpu === null ? 0 : Math.max(0, (own[1] - own[0]) / 1000 - cpu);
    L.push({ i, all, code: Math.max(0, ours - cleanIn - glms), graphics: glms, cleanup: clean, browser: Math.max(0, busy - ours - Math.max(0, clean - cleanIn)), waiting: Math.max(0, all - Math.max(busy, ours)), lost, cpu, gpuBusy: cover(gpuBusy, a, b) / 1000, fn, a });
  }
  const parts = ['code', 'graphics', 'cleanup', 'browser', 'waiting'], usual = Object.fromEntries([...parts, 'all', 'lost', 'gpuBusy'].map((k) => [k, mid(L.map((x) => x[k]))])), late = L.filter((x) => x.all > LATE);
  for (const x of late) { x.why = parts.reduce((m, k) => (x[k] - usual[k] > x[m] - usual[m] ? k : m)); if (x.why === 'waiting' && x.gpuBusy - usual.gpuBusy > (x.waiting - usual.waiting) / 2) x.why = 'waiting for the graphics process'; if (x.lost - usual.lost > 0.5 * (x.all - usual.all) && (x.why === 'code' || x.why === 'graphics')) x.why += ', thread stood still'; }
  console.log(`\n${name}: ${L.length} pictures, ${late.length} over ${LATE} ms (${f1(100 * late.length / L.length)} %). Ordinary picture (middle, ms): ${[...parts, 'all', 'lost', 'gpuBusy'].map((k) => k + ' ' + f1(usual[k])).join('  ')}   graphics card itself: ${f1(mid(pic.map((p) => p[2])))} ms`);
  const W = {}; for (const x of late) (W[x.why] ||= []).push(x);
  console.table(Object.entries(W).sort((a, b) => b[1].length - a[1].length).map(([why, l]) => ({ why, late: l.length, ms: f1(sum(l.map((x) => x.all)) / l.length), longest: f1(Math.max(...l.map((x) => x.all))), ...Object.fromEntries([...parts, 'lost', 'gpuBusy'].map((k) => [k, f1(sum(l.map((x) => x[k])) / l.length)])) })));
  if (marks.length < pic.length * 0.97) console.log(`the recording was full after ${marks.length} of ${pic.length} pictures: make SECS smaller`);
  const web = M.web.sort((a, b) => a[0] - b[0]), kinds = (l) => { const m = {}; for (const x of l) for (const w of web) { if (w[0] >= x.a + x.all * 1000) break; if (w[0] >= x.a) m[w[2]] = (m[w[2]] || 0) + (w[1] - w[0]) / 1000 / l.length; } return m; }, wl = kinds(late), wa = kinds(L.filter((x, i) => i % 5 === 0));
  console.log('the browser\'s work by kind (one can hold another), late / average, ms: ' + Object.entries(wl).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} ${f1(v)} / ${f1(wa[k] || 0)}`).join('   '));
  // which of our functions, and which step of the picture, took more than usual in the late ones
  const add = (l) => { const m = new Map(); for (const x of l) for (const [k, v] of x.fn) m.set(k, (m.get(k) || 0) + v / l.length); return m; }, A = add(late), B = add(L);
  console.log('functions, own time in a late picture and in an average one, ms:'); for (const [k, v] of [...A].sort((x, y) => (y[1] - (B.get(y[0]) || 0)) - (x[1] - (B.get(x[0]) || 0))).slice(0, 25)) console.log(`  ${f1(v).toString().padStart(5)} ${f1(B.get(k) || 0).toString().padStart(5)}  ${k}`);
  const off = Math.min(0, pic.length - marks.length), lateP = late.map((x) => pic[x.i + off]).filter(Boolean); if (lateP.length) console.log('steps, late / average, ms: ' + steps.map((n, i) => `${n} ${f1(sum(lateP.map((p) => p[4][i])) / lateP.length)} / ${f1(sum(pic.map((p) => p[4][i])) / pic.length)}`).join('   '));
  console.log('do they come in a row? late pictures with another late one right before: ' + late.filter((x, i) => i && late[i - 1].i === x.i - 1).length + ' of ' + late.length + '; the ten longest at s: ' + late.slice().sort((a, b) => b.all - a.all).slice(0, 10).map((x) => `${f1((x.a - marks[0]) / 1e6)} (${f1(x.all)}, ${x.why})`).join('  '));
  console.log('memory cleanup, longest of each kind, ms (how many): ' + [...M.kinds].filter(([, v]) => v > 1000).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${f1(v / 1000)} (${M.count.get(k)})`).join('  '));
  // every other program on the PC: cores used while the raid ran, and whether late pictures fall where it is busy
  const rows = new Map(), rate = []; for (let i = 1; i < seen.length; i++) { const [t1, p1] = seen[i], [t0, p0] = seen[i - 1], in1 = pic.filter((p) => p[0] > t0 && p[0] <= t1); if (!in1.length) continue; let tot = 0; const u = {}; for (const k in p1) if (k in p0) { const c = (p1[k] - p0[k]) / (t1 - t0); if (c > 0.02) { u[k] = c; tot += c; } } rate.push({ late: in1.filter((p) => p[1] > LATE).length / in1.length, u, tot, t0, t1 }); }
  const t00 = pic[0][0], lateAt = late.map((x) => t00 + (x.a - marks[0]) / 1000); for (const r of rate) r.n = lateAt.filter((t) => t > r.t0 && t <= r.t1).length; const lateSum = sum(rate.map((r) => r.n)) || 1;
  for (const r of rate) for (const k in r.u) { const o = rows.get(k) || { program: k, cores: 0, inLate: 0, most: 0 }; o.cores += r.u[k] / rate.length; o.inLate += r.u[k] * r.n / lateSum; o.most = Math.max(o.most, r.u[k]); rows.set(k, o); }
  console.log(`programs, processor cores used on average, in the half seconds of the late pictures (weighed by how many), and at most; ${cores} threads in this PC, all together ${f1(sum(rate.map((r) => r.tot)) / (rate.length || 1))}`);
  console.table([...rows.values()].sort((a, b) => b.cores - a.cores).slice(0, 14).map((o) => ({ program: o.program, cores: +o.cores.toFixed(2), inLate: +o.inLate.toFixed(2), most: +o.most.toFixed(2) })));
}
