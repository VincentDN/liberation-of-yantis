// Tiny DOM helpers for the overlay: build elements and buttons without a framework; buttons emit ui:click and ui:hover.
import { emit } from './events.js';
export function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids.flat().filter((k) => k != null));
  return n;
}

export function button(label, onClick, cls = '') {
  return el('button', { type: 'button', className: cls, textContent: label, onclick: (e) => { emit('ui:click', {}); onClick(e); }, onmouseenter: () => emit('ui:hover', {}) });
}
