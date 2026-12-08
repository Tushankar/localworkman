import { initDisclosures } from './disclosure';
import { initPressFeedback } from './press';
import { initScrollReveal } from './reveal';

export { animateHeightFrom } from './disclosure';

let started = false;

/** Start the site-wide motion layer. Call once, before React renders, so first-paint cards are caught. */
export function initMotion(root) {
  if (started || typeof window === 'undefined') return;
  started = true;
  initPressFeedback();
  initDisclosures();
  initScrollReveal(root);
}
