// Start honest loading feedback before page modules; show failures rather than leaving an endless spinner.
import {setLoader, loaderProgress, loaderError} from './loader.js';
export const LOADING_TIPS = [
  'Hold R in cover to check your magazine before stepping into an Occupier patrol.',
  'Hold C to drop prone. Low profile and tighter fire keep rebels alive on open ground.',
  'Press T when contact breaks out. Slow-mo buys the second you need to line up the shot.',
  'Hold H to patch wounds behind cover. Bleeding out leaves your kit on the street.',
  'Occupier patrols radio their post on sight. Drop the spotter or shift ground fast.',
  'Every piece of kit you carry into a raid is at stake until you reach an extract.',
  'Ambush Occupier convoys along the pass to arm new rebels without draining camp scrip.',
  'Switch fire modes with B. Semi-auto saves scarce rounds when holding a ridge.',
  'Search fallen Occupiers and crates with F, then pull out before reinforcements arrive.',
  'Lean around corners with Q and E. Never give a checkpoint sentry your whole chest.',
  'Rest wounded rebels in friendly villages. A dead fighter cannot be replaced in a day.',
  'Yantis is won region by region. Take checkpoints, starve the Occupier, then strike.',
];
const loading = document.querySelector('.nk-cover:has(.nk-loader), .nk-loader');
if (loading) {
  const tip = loading.querySelector('.loya-load-copy p');
  if (tip && LOADING_TIPS.length) tip.textContent = LOADING_TIPS[Math.floor(Math.random() * LOADING_TIPS.length)];
  const text = loading.querySelector('.nk-text') || loading.closest('.nk-loader')?.querySelector('.nk-text');
  setLoader(loading, text?.textContent || 'Preparing page');
  loaderProgress(loading, null);
  const failed = () => {
    if (!loading.hidden) loaderError(loading, 'Loading failed. Check your connection, then reload this page to retry.');
  };
  addEventListener('error', failed);
  addEventListener('unhandledrejection', failed);
}
