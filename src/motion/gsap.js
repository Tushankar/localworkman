import { gsap } from 'gsap';

// One shared GSAP instance and one live reduced-motion flag for every motion module.
gsap.defaults({ ease: 'power3.out', duration: 0.4 });
// Transforms on the GPU; GSAP drops will-change again when each tween ends
gsap.config({ force3D: 'auto', nullTargetWarn: false });

const query = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
let reduced = !!query?.matches;
query?.addEventListener?.('change', (e) => {
  reduced = e.matches;
});

export const prefersReducedMotion = () => reduced;

// While GSAP drives an element's transform, CSS transitions on transform would smooth every
// frame GSAP writes and turn the motion mushy. This class switches them off for the tween's life.
export const LIVE_CLASS = 'lw-motion-live';

export { gsap };
