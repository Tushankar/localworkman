import { gsap, LIVE_CLASS, prefersReducedMotion } from './gsap';

// Pieces of the homepage header that change place when it docks into the one-row navbar
const PARTS = [
  '.lw-logo',
  '.lw-hero-headline',
  '.lw-loc-wrap',
  '.lw-radius-wrap',
  '.lw-query-wrap',
  '.lw-download-cta',
  '.lw-nav-link',
  '.lw-nav > .lw-notify-btn',
  '.lw-nav > .lw-dropdown-host',
  '.lw-nav > .lw-login-btn',
].join(',');

const shown = (r) => r.width > 0 && r.height > 0;

/**
 * FLIP the header between its tall hero layout and the docked navbar layout.
 * Call right after React has applied (or removed) `is-scrolled`: the class is flipped
 * back for one measure of where each part was, then every part glides from there to
 * its new place. Parts that only exist in the new layout fade in.
 */
export function animateHeaderDock(header, docked) {
  if (!header) return;
  const els = Array.from(header.querySelectorAll(PARTS));
  gsap.killTweensOf(els);
  gsap.set(els, { clearProps: 'transform,opacity' });
  els.forEach((el) => el.classList.remove(LIVE_CLASS));
  if (prefersReducedMotion()) return;

  header.classList.toggle('is-scrolled', !docked);
  const first = els.map((el) => el.getBoundingClientRect());
  header.classList.toggle('is-scrolled', docked);
  const last = els.map((el) => el.getBoundingClientRect());

  const moving = [];
  const tl = gsap.timeline({
    defaults: { duration: 0.5, ease: 'power3.out' },
    onComplete: () => {
      moving.forEach((el) => el.classList.remove(LIVE_CLASS));
      gsap.set(moving, { clearProps: 'transform,opacity' });
    },
  });

  els.forEach((el, i) => {
    const a = first[i];
    const b = last[i];
    if (!shown(b)) return;

    if (!shown(a)) {
      moving.push(el);
      el.classList.add(LIVE_CLASS);
      tl.fromTo(
        el,
        { opacity: 0, y: docked ? 6 : -10 },
        { opacity: 1, y: 0, duration: 0.4 },
        0.14
      );
      return;
    }

    const dx = a.left - b.left;
    const dy = a.top - b.top;
    const scale = el.matches('.lw-logo') && b.height ? a.height / b.height : 1;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(scale - 1) < 0.01) return;

    moving.push(el);
    el.classList.add(LIVE_CLASS);
    tl.from(el, { x: dx, y: dy, scale, transformOrigin: 'left center' }, 0);
  });
}
