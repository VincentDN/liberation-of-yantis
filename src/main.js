// Boot: one renderer and one screen at a time, driven by the flow state machine and the saved campaign.
import * as THREE from 'three';
import { next } from './flow.js';
import { newCampaign } from './campaign.js';
import { load, save, clear } from './save.js';
import { simulate } from './input.js';
import { emit } from './events.js';
import { initAudio, setListener, openAudioSettings } from './audio.js';
import { el, button } from './dom.js';
import * as title from './scene-title.js';
import * as overworld from './scene-overworld.js';
import * as raid from './scene-raid.js';
import * as debrief from './scene-debrief.js';
import * as end from './scene-end.js';
import * as range from './scene-range.js';
import * as operator from './scene-operator.js';

const SCREENS = { title, overworld, raid, debrief, end, range, operator };
const canvas = document.getElementById('view');
const ui = document.getElementById('ui');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

const game = { screen: 'title', campaign: load(localStorage), current: null, renderer, ui, test: new URLSearchParams(location.search).has('test') };

/** Moves to the screen the event leads to; `data` carries what that screen needs (target region, raid outcome). */
game.go = (event, data = {}) => {
  if (event === 'start') { clear(localStorage); game.campaign = newCampaign(); }
  game.current?.exit?.(game);
  game.screen = next(game.screen, event);
  if (game.campaign) save(localStorage, game.campaign);
  ui.replaceChildren();
  game.current = SCREENS[game.screen];
  Promise.resolve(game.current.enter(game, data)).catch((e) => console.error('[screen]', game.screen, e));
  document.body.dataset.screen = game.screen;
  emit('screen', { name: game.screen });
};

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  game.current?.resize?.(innerWidth / innerHeight);
}
addEventListener('resize', resize);

let last = performance.now();
let listener = null;
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const view = game.current?.frame?.(dt);
  if (view) {
    if (view.camera !== listener) { listener = view.camera; setListener(listener); }
    renderer.render(view.scene, view.camera);
  }
});

game.current = title;
title.enter(game);
document.body.dataset.screen = 'title';
initAudio({}).catch((e) => console.warn('[audio]', e));
emit('screen', { name: 'title' });

// Sound settings: a corner button on every screen opens the audio lane's panel.
const settings = el('section', { className: 'panel settings-panel', hidden: true });
const gear = button('Sound', () => {
  settings.hidden = !settings.hidden;
  if (!settings.hidden && !settings.childElementCount) { openAudioSettings(settings); settings.append(button('Close', () => { settings.hidden = true; })); }
}, 'settings-button');
document.body.append(gear, settings);
resize();
window.__loya = game; // test hook
if (game.test) window.__loyaInput = simulate;
