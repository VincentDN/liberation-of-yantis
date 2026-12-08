// The raid HUD: ammo and fire mode, health with bleeds, bandage progress, hit marker X, prompts. No crosshair (realism rule).
import { el } from './dom.js';

export function createHud(ui) {
  const ammo = el('div', { className: 'hud-ammo' });
  const body = el('div', { className: 'hud-body' });
  const prompt = el('div', { className: 'hud-prompt' });
  const marker = el('div', { className: 'hud-hit', textContent: '✕' });
  const help = el('div', { className: 'hud-help', textContent: 'Click to play · WASD move · Shift sprint · C crouch · Q/E lean · R reload · B fire mode · 1/2 guns · Hold H bandage · F take · Esc pause' });
  const root = el('div', { className: 'hud' }, prompt, marker, el('div', { className: 'hud-bottom' }, body, help, ammo));
  ui.append(root);
  let hitT = 0;
  return {
    root,
    hitMarker(kill) { hitT = 0.18; marker.classList.toggle('kill', !!kill); },
    prompt(text) { prompt.textContent = text || ''; },
    update(dt, gun, b) {
      hitT = Math.max(0, hitT - dt);
      marker.style.opacity = hitT > 0 ? '1' : '0';
      ammo.textContent = gun ? `${gun.def.name} · ${gun.reloading > 0 ? 'reloading' : `${gun.mag} / ${gun.reserve}`} · ${gun.mode}` : '';
      body.textContent = `HP ${Math.ceil(b.hp)}${b.bleeds ? ` · bleeding ×${b.bleeds}` : ''} · bandages ${b.bandages}${b.bandaging > 0 ? ` · bandaging ${Math.round((b.bandaging / 2.5) * 100)} %` : ''}`;
      body.classList.toggle('bleed', b.bleeds > 0);
    },
    setHelp(on) { help.style.display = on ? '' : 'none'; },
  };
}
