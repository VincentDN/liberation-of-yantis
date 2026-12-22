// Lets Node load the island's modules as the browser does: 'pp/' is island/, 'three' the island's own copy (the import map in island.html). Import it first.
// LOYA_WHATIF tries another number without touching the game: JSON {"shared/campaign/territory.js": [["COUNTER_DELAY = 24", "COUNTER_DELAY = 48"]]}
// replaces that text as the module loads (the text must be there exactly once).
import {registerHooks} from 'node:module';
const ISLAND = new URL('../../../island/', import.meta.url), THREE = new URL('vendor/three.module.min.js', ISLAND).href, WHATIF = JSON.parse(process.env.LOYA_WHATIF || '{}');
registerHooks({
  resolve: (spec, ctx, next) => next(spec.startsWith('pp/') ? new URL(spec.slice(3), ISLAND).href : spec === 'three' ? THREE : spec.startsWith('three/addons/') ? new URL(`vendor/addons/${spec.slice(13)}`, ISLAND).href : spec, ctx),
  load(url, ctx, next) {
    const out = next(url, ctx), swaps = url.startsWith(ISLAND.href) && WHATIF[url.slice(ISLAND.href.length)];
    if (!swaps) return out;
    let source = String(typeof out.source === 'string' ? out.source : new TextDecoder().decode(out.source));
    for (const [a, b] of swaps) {
      if (source.split(a).length !== 2) throw new Error(`LOYA_WHATIF: "${a}" is not in ${url} exactly once`);
      source = source.replace(a, () => b);
    }
    return {...out, source};
  },
});
