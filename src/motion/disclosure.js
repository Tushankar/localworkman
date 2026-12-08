import { gsap, prefersReducedMotion } from './gsap';

/**
 * Animate an element from the height it had before a React state change to its new height.
 * Capture `fromHeight` (el.offsetHeight) just before setState, then call this in useLayoutEffect.
 * Contents fade in when it grows.
 */
export function animateHeightFrom(el, fromHeight, reveal = []) {
  if (!el || fromHeight == null || prefersReducedMotion()) return;
  const to = el.offsetHeight;
  if (Math.abs(to - fromHeight) < 2) return;
  gsap.fromTo(
    el,
    { height: fromHeight, overflow: 'hidden' },
    { height: to, duration: 0.38, ease: 'power3.out', overwrite: 'auto', clearProps: 'height,overflow' }
  );
  const fresh = reveal.filter(Boolean);
  if (to > fromHeight && fresh.length) {
    gsap.fromTo(fresh, { opacity: 0, y: -6 }, { opacity: 1, y: 0, duration: 0.35, delay: 0.06, stagger: 0.04, clearProps: 'transform,opacity' });
  }
}

/*
 * Every native <details> opens and closes with a height slide instead of snapping.
 * Opt out with data-no-disclosure-anim on the <details>.
 */
export function initDisclosures() {
  document.addEventListener('click', (e) => {
    const summary = e.target instanceof Element ? e.target.closest('summary') : null;
    const details = summary?.parentElement;
    if (!(details instanceof HTMLDetailsElement) || details.hasAttribute('data-no-disclosure-anim')) return;
    if (e.defaultPrevented || prefersReducedMotion()) return;
    e.preventDefault();

    gsap.killTweensOf(details);
    const from = details.offsetHeight;
    const opening = !details.open;

    // Measure the end height by flipping open for a moment (no paint happens in between)
    details.open = !details.open;
    const to = details.offsetHeight;
    if (!opening) details.open = true;

    gsap.fromTo(
      details,
      { height: from, overflow: 'hidden' },
      {
        height: to,
        duration: opening ? 0.38 : 0.3,
        ease: opening ? 'power3.out' : 'power2.inOut',
        onComplete: () => {
          if (!opening) details.open = false;
          gsap.set(details, { clearProps: 'height,overflow' });
        },
      }
    );
    if (opening) {
      const body = [...details.children].filter((c) => c !== summary);
      gsap.fromTo(body, { opacity: 0, y: -6 }, { opacity: 1, y: 0, duration: 0.35, delay: 0.05, clearProps: 'transform,opacity' });
    }
  });
}
