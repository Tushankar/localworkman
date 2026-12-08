import { gsap, LIVE_CLASS, prefersReducedMotion } from './gsap';

/*
 * Press feedback for every clickable control, from three listeners on the document:
 * the control squeezes on pointer down and springs back on release, and its icon plays a short
 * animation matched to what the control does (a bell rings, a theme toggle spins, an arrow nudges).
 * Opt out with data-no-press on the control or data-no-icon-anim for just the icon.
 */

const PRESS_SEL = [
  'button',
  '[role="button"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[role="option"]',
  '.lw-btn',
  'a[class*="-btn"]',
  'summary',
  '.lw-nav-link',
  '.lw-cat-item',
  '.lw-store-badge',
  '.pt-chip',
  '.pt-quick-chip',
  '.pt-slot',
  '.pt-lead',
].join(',');

// Maps and text fields handle their own pointer input; category tiles animate their own icons
const SKIP_SEL = '[data-no-press], .leaflet-container';
const SKIP_ICON_SEL = '[data-no-icon-anim], .lw-cat-item';
const TOUCH_DELAY = 70; // ms before a touch squeezes, so starting a scroll over a button doesn't twitch it

const pressTarget = (node) => {
  if (!(node instanceof Element)) return null;
  if (node.closest('input, textarea, select, [contenteditable="true"]')) return null;
  const el = node.closest(PRESS_SEL);
  if (!el || el.closest(SKIP_SEL)) return null;
  if (el.matches(':disabled, [aria-disabled="true"]')) return null;
  // An inline transform React set (a carousel slide, a positioned popover) is not ours to touch
  if (el.style.transform && !el.classList.contains(LIVE_CLASS)) return null;
  return el;
};

// Small controls squeeze more than wide ones, so both read as the same press
const scaleFor = (el) => {
  const r = el.getBoundingClientRect();
  const area = r.width * r.height;
  if (area < 2500) return 0.88;
  if (area < 12000) return 0.95;
  if (area < 60000) return 0.975;
  return 0.99;
};

const release = (el) => {
  gsap.to(el, {
    scale: 1,
    duration: 0.5,
    ease: 'elastic.out(1, 0.55)',
    overwrite: 'auto',
    onComplete: () => {
      gsap.set(el, { clearProps: 'transform' });
      el.classList.remove(LIVE_CLASS);
    },
  });
};

const squeeze = (el) => {
  el.classList.add(LIVE_CLASS);
  gsap.to(el, { scale: scaleFor(el), duration: 0.12, ease: 'power2.out', overwrite: 'auto' });
};

// ---------- icons ----------

const findIcon = (el) => {
  if (el.closest(SKIP_ICON_SEL)) return null;
  for (const svg of el.querySelectorAll('svg')) {
    const cls = svg.getAttribute('class') || '';
    if (/chevron|caret/i.test(cls) || svg.closest('[data-no-icon-anim]')) continue;
    // Icons only: a large illustration inside a card is left alone
    const { width } = svg.getBoundingClientRect();
    if (width > 0 && width <= 40) return svg;
  }
  return null;
};

const KINDS = [
  ['ring', /notif|bell|alert|phone|call|show number|ring/],
  ['close', /close|dismiss|remove|clear|cancel|delete/],
  ['heart', /favou?rite|heart|\blike|shortlist|bookmark/],
  ['drop', /download|export|pdf|csv|transcript/],
  ['spin', /theme|dark mode|light mode|refresh|reload|sync|retry|setting|gear|language|globe/],
  ['plus', /\badd\b|plus|\bnew\b|create/],
  ['back', /\bback\b|prev|previous/],
  ['forward', /next|send|submit|continue|forward|arrow|view all|see all|explore/],
];

const kindCache = new WeakMap();
const iconKind = (el, svg) => {
  if (el.dataset.iconAnim) return el.dataset.iconAnim;
  if (kindCache.has(el)) return kindCache.get(el);
  const hint = [
    el.getAttribute('aria-label'),
    el.getAttribute('title'),
    typeof el.className === 'string' ? el.className : '',
    svg.getAttribute('class'),
    (el.textContent || '').slice(0, 40),
  ]
    .join(' ')
    .toLowerCase();
  const kind = (KINDS.find(([, re]) => re.test(hint)) || ['pop'])[0];
  kindCache.set(el, kind);
  return kind;
};

// Each recipe moves transform (and opacity on entry) only, so nothing triggers layout
const RECIPES = {
  pop: (svg) => gsap.fromTo(svg, { scale: 0.7 }, { scale: 1, duration: 0.45, ease: 'back.out(3)' }),
  ring: (svg) =>
    gsap.to(svg, {
      keyframes: { rotation: [0, -16, 13, -9, 5, 0], easeEach: 'sine.inOut' },
      transformOrigin: '50% 15%',
      duration: 0.55,
      ease: 'none',
    }),
  spin: (svg) => gsap.fromTo(svg, { rotation: -150, scale: 0.6 }, { rotation: 0, scale: 1, duration: 0.55, ease: 'back.out(2)' }),
  // A cross and a plus look identical after a quarter turn, so clearing the rotation afterwards is invisible
  close: (svg) => gsap.fromTo(svg, { rotation: 0 }, { rotation: 90, duration: 0.3, ease: 'power2.out' }),
  plus: (svg) => gsap.fromTo(svg, { rotation: 0 }, { rotation: 90, duration: 0.4, ease: 'back.out(2)' }),
  heart: (svg) => gsap.to(svg, { keyframes: { scale: [1, 0.75, 1.3, 1], easeEach: 'power2.out' }, duration: 0.5, ease: 'none' }),
  drop: (svg) => gsap.to(svg, { keyframes: { y: [0, 4, -1, 0], easeEach: 'power2.inOut' }, duration: 0.45, ease: 'none' }),
  forward: (svg) => gsap.to(svg, { keyframes: { x: [0, 5, 0], easeEach: 'power2.inOut' }, duration: 0.4, ease: 'none' }),
  back: (svg) => gsap.to(svg, { keyframes: { x: [0, -5, 0], easeEach: 'power2.inOut' }, duration: 0.4, ease: 'none' }),
  // The control swapped its icon on click (sun to moon, eye to eye-off): grow the new one in
  enter: (svg, kind) =>
    gsap.fromTo(
      svg,
      { scale: 0.5, opacity: 0, rotation: kind === 'spin' ? -90 : 0 },
      { scale: 1, opacity: 1, rotation: 0, duration: 0.42, ease: 'back.out(2.2)' }
    ),
};

const playIcon = (svg, recipe, kind) => {
  gsap.killTweensOf(svg);
  svg.classList.add(LIVE_CLASS);
  const tween = RECIPES[recipe](svg, kind);
  tween.eventCallback('onComplete', () => {
    gsap.set(svg, { clearProps: 'transform,opacity' });
    svg.classList.remove(LIVE_CLASS);
  });
};

const animateIconAfterClick = (el) => {
  const before = findIcon(el);
  // React re-renders on the click; look again a frame later to see whether the icon was swapped
  requestAnimationFrame(() => {
    if (!el.isConnected) return;
    const after = findIcon(el);
    if (!after) return;
    const kind = iconKind(el, after);
    playIcon(after, after !== before ? 'enter' : kind, kind);
  });
};

// ---------- wiring ----------

export function initPressFeedback() {
  let active = null;
  let touchTimer = 0;
  let squeezed = false;

  const end = () => {
    clearTimeout(touchTimer);
    if (active && squeezed) release(active);
    active = null;
    squeezed = false;
  };

  document.addEventListener(
    'pointerdown',
    (e) => {
      if (prefersReducedMotion() || e.button !== 0) return;
      const el = pressTarget(e.target);
      if (!el) return;
      end();
      active = el;
      if (e.pointerType === 'touch') {
        touchTimer = setTimeout(() => {
          squeezed = true;
          squeeze(el);
        }, TOUCH_DELAY);
      } else {
        squeezed = true;
        squeeze(el);
      }
    },
    { passive: true, capture: true }
  );
  document.addEventListener('pointerup', end, { passive: true, capture: true });
  document.addEventListener('pointercancel', end, { passive: true, capture: true });
  window.addEventListener('blur', end);

  document.addEventListener(
    'click',
    (e) => {
      if (prefersReducedMotion()) return;
      const el = pressTarget(e.target);
      if (!el) return;
      // Keyboard (detail 0) and quick taps never squeezed: give them a short pulse instead
      if (e.detail === 0 || !el.classList.contains(LIVE_CLASS)) {
        el.classList.add(LIVE_CLASS);
        gsap.fromTo(el, { scale: scaleFor(el) }, { scale: 1, duration: 0.45, ease: 'back.out(3)', overwrite: 'auto', onComplete: () => {
          gsap.set(el, { clearProps: 'transform' });
          el.classList.remove(LIVE_CLASS);
        } });
      }
      animateIconAfterClick(el);
    },
    { capture: true }
  );
}
