// Save and load the campaign in localStorage under one versioned key; storage is injected so tests run in Node.
import { SAVE_VERSION } from './campaign.js';

export const SAVE_KEY = 'loya-save-v1';

export function save(storage, campaign) {
  storage.setItem(SAVE_KEY, JSON.stringify(campaign));
}

/** Returns the saved campaign, or null when there is none or it is unreadable or from another version. */
export function load(storage) {
  try {
    const c = JSON.parse(storage.getItem(SAVE_KEY) || 'null');
    return c && c.v === SAVE_VERSION ? c : null;
  } catch {
    return null;
  }
}

export function clear(storage) {
  storage.removeItem(SAVE_KEY);
}
