// Tiny DOM helpers for the overlay: build elements and buttons without a framework.
export function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids.flat().filter((k) => k != null));
  return n;
}

export function button(label, onClick, cls = '') {
  return el('button', { type: 'button', className: cls, textContent: label, onclick: onClick });
}
