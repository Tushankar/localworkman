import { gsap, LIVE_CLASS, prefersReducedMotion } from './gsap';

/*
 * Scroll reveal for cards and panels across every page.
 * A MutationObserver sees each card the moment React adds it (before the browser paints it),
 * sets it a little lower and transparent, and hands it to one shared IntersectionObserver.
 * Cards entering the viewport in the same frame rise in together with a short stagger.
 * Each card animates once; only transform and opacity move, and the inline styles are cleared after.
 * Mark anything with data-reveal to opt it in, data-no-reveal to opt it (and its contents) out.
 */

const REVEAL_SEL = [
  '[data-reveal]',
  '.lw-section-box',
  '.lw-showcase-panel',
  '.lw-activity-card',
  '.lw-editorial-card',
  '.lw-story-item',
  '.lw-vetting-item',
  '.lw-dispute-card',
  '.lw-tier-card',
  '.lw-faq-item',
  '.lw-result',
  '.lw-card',
  '.filter-card',
  '.pt-panel',
  '.pt-stat',
  '.pt-progress-card',
  '.ct-card',
  '.ct-panel',
  '.ct-side-card',
  '.ct-form-card',
  '.tu-card',
  '.tu-quote-card',
  '.jd-review-item',
  '.jd-service-item',
].join(',');

// Overlays animate themselves; headers and maps must never blink
const EXCLUDE_SEL = '[data-no-reveal], [role="dialog"], [role="menu"], [role="listbox"], header, .leaflet-container';
const PENDING = 'data-reveal-pending';
const OFFSET_Y = 16;

export function initScrollReveal(root) {
  if (!root || typeof IntersectionObserver === 'undefined' || typeof MutationObserver === 'undefined') return;

  const seen = new WeakSet();
  let queue = [];
  let frame = 0;

  const finish = (el) => {
    gsap.set(el, { clearProps: 'transform,opacity' });
    el.classList.remove(LIVE_CLASS);
  };

  const flush = () => {
    frame = 0;
    const batch = queue.filter((el) => el.isConnected);
    queue = [];
    if (!batch.length) return;
    // Top-to-bottom, so the stagger runs in reading order
    batch.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    gsap.to(batch, {
      opacity: 1,
      y: 0,
      duration: 0.55,
      ease: 'power3.out',
      overwrite: 'auto',
      // A long batch still finishes quickly: the whole stagger stays under 0.4s
      stagger: { each: Math.min(0.07, 0.4 / batch.length), onComplete() { finish(this.targets()[0]); } },
    });
  };

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        io.unobserve(entry.target);
        entry.target.removeAttribute(PENDING);
        queue.push(entry.target);
      }
      if (queue.length && !frame) frame = requestAnimationFrame(flush);
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.01 }
  );

  const consider = (el) => {
    if (seen.has(el)) return;
    seen.add(el);
    if (prefersReducedMotion()) return;
    if (el.closest(EXCLUDE_SEL)) return;
    // Inside a card that is still waiting to reveal: that card's motion carries this one
    if (el.parentElement?.closest(`[${PENDING}]`)) return;
    // React owns an inline transform here (a slide, a drag): leave it be
    if (el.style.transform) return;
    el.setAttribute(PENDING, '');
    el.classList.add(LIVE_CLASS);
    gsap.set(el, { opacity: 0, y: OFFSET_Y });
    io.observe(el);
  };

  const scan = (node) => {
    if (node.nodeType !== 1) return;
    if (node.matches(REVEAL_SEL)) consider(node);
    node.querySelectorAll(REVEAL_SEL).forEach(consider);
  };

  // Runs as a microtask after each React commit, so cards are hidden before their first paint
  new MutationObserver((records) => {
    for (const record of records) record.addedNodes.forEach(scan);
  }).observe(root, { childList: true, subtree: true });

  scan(root);
}
