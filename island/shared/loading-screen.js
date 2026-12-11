// Start honest loading feedback before page modules; show failures rather than leaving an endless spinner.
import {setLoader, loaderProgress, loaderError} from './loader.js';
// Gemini's N14 tips: the list is island.html's #loyaTips data block (the game page's shell.html has the same one), and the inline
// script beside the loading screen already showed one at first paint, before this module ran (roadmap S16, no text swapping in late).
export const LOADING_TIPS = (() => { try { const a = JSON.parse(document.getElementById('loyaTips')?.textContent || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } })();
const loading = document.querySelector('.nk-cover:has(.nk-loader), .nk-loader');
if (loading) {
  const tip = loading.querySelector('.loya-load-tip');
  if (tip && !tip.textContent && LOADING_TIPS.length) tip.textContent = LOADING_TIPS[Math.floor(Math.random() * LOADING_TIPS.length)];
  const text = loading.querySelector('.nk-text') || loading.closest('.nk-loader')?.querySelector('.nk-text');
  setLoader(loading, text?.textContent || 'Preparing page');
  loaderProgress(loading, null);
  const failed = () => {
    if (!loading.hidden) loaderError(loading, 'Loading failed. Check your connection, then reload this page to retry.');
  };
  addEventListener('error', failed);
  addEventListener('unhandledrejection', failed);
}
