(() => {
  'use strict';
  const root = document.documentElement;
  const motion = matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  const hotspots = {
    default: [0, 0], pointer: [0, 0], wait: [0, 0], 'not-allowed': [0, 0],
    text: [5, 8], move: [32, 32], 'nwse-resize': [32, 32],
    'nesw-resize': [32, 32], 'ns-resize': [32, 32], 'ew-resize': [32, 32]
  };
  const layer = document.createElement('span');
  layer.className = 'juyuso-cursor-layer';
  layer.setAttribute('aria-hidden', 'true');
  const sprites = new Map();
  let current = null;
  let last = null;
  let scheduled = false;
  function hide() {
    root.classList.remove('juyuso-cursor-active');
    last = null;
  }
  function init() {
    if (sprites.size) return;
    for (const kind of Object.keys(hotspots)) {
      const img = new Image(64, 64);
      img.alt = '';
      img.draggable = false;
      img.hidden = true;
      img.addEventListener('load', () => { if (last) schedule(); });
      img.src = 'cursor-web/' + kind + '.webp';
      layer.append(img);
      sprites.set(kind, img);
    }
    document.body.append(layer);
  }
  function draw() {
    scheduled = false;
    if (!last || !motion.matches || document.hidden || document.querySelector('dialog[open]')) {
      hide();
      return;
    }
    const {x, y, target} = last;
    const hit = target?.isConnected && target instanceof Element ? target : document.elementFromPoint(x, y);
    const kind = hit && getComputedStyle(hit).getPropertyValue('--juyuso-cursor-kind').trim();
    const key = Object.hasOwn(hotspots, kind) ? kind : 'default';
    const img = sprites.get(key);
    if (!img || !img.complete || !img.naturalWidth) {
      root.classList.remove('juyuso-cursor-active');
      return;
    }
    const [dx, dy] = hotspots[key];
    layer.style.transform = 'translate3d(' + (x - dx) + 'px,' + (y - dy) + 'px,0)';
    if (current !== img) {
      if (current) current.hidden = true;
      current = img;
      img.hidden = false;
    }
    root.classList.add('juyuso-cursor-active');
  }
  function schedule() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(draw); }
  }
  function follow(event) {
    if (!motion.matches || event.pointerType !== 'mouse') { hide(); return; }
    if (document.querySelector('dialog[open]')) { hide(); return; }
    init();
    last = {x: event.clientX, y: event.clientY, target: event.target};
    schedule();
  }
  for (const type of ['pointermove','pointerover','pointerdown','pointerup']) {
    document.addEventListener(type, follow, {capture: true, passive: true});
  }
  document.addEventListener('pointerout', e => {
    if (!e.relatedTarget) hide();
  }, true);
  document.addEventListener('pointercancel', hide, true);
  window.addEventListener('blur', hide);
  document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); });
  motion.addEventListener('change', hide);
  // Keep the standard custom native cursor inside top-layer dialogs;
  // they would otherwise cover a document-level animated sprite.
  for (const dialog of document.querySelectorAll('dialog')) {
    new MutationObserver(() => { if (dialog.open) hide(); }).observe(dialog, {attributes:true, attributeFilter:['open']});
  }
})();
