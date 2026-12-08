// Boot: one renderer and one screen at a time, driven by the flow state machine and the saved campaign.
import * as THREE from 'three';
import { next } from './flow.js';
import { newCampaign } from './campaign.js';
import { load, save, clear } from './save.js';
import { simulate } from './input.js';
import * as title from './scene-title.js';
import * as overworld from './scene-overworld.js';
import * as raid from './scene-raid.js';
import * as debrief from './scene-debrief.js';
import * as end from './scene-end.js';
import * as range from './scene-range.js';

const SCREENS = { title, overworld, raid, debrief, end, range };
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
};

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  game.current?.resize?.(innerWidth / innerHeight);
}
addEventListener('resize', resize);

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const view = game.current?.frame?.(dt);
  if (view) renderer.render(view.scene, view.camera);
});

game.current = title;
title.enter(game);
document.body.dataset.screen = 'title';
resize();
window.__loya = game; // test hook
if (game.test) window.__loyaInput = simulate;
