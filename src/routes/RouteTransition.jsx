import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import '../styles/route-transition.css';

/*
 * Page-change motion, kept deliberately quiet:
 * - RouteProgress: a thin accent bar at the very top. It starts the moment an
 *   internal link is clicked (pages are lazy-loaded, so the old page stays on screen
 *   while the next one downloads) and completes when the new page has mounted.
 * - PageFade: the new page fades in. Opacity only, and only while the animation runs
 *   (fill-mode backwards), so no transform or stacking context is left on an ancestor
 *   of fixed modals or sticky columns. Cards then rise in via motion/reveal.js as usual.
 */

const START = 'lw:route-start';
const READY = 'lw:route-ready';
const MIN_VISIBLE_MS = 260; // a fast navigation still shows the bar long enough to read as feedback
const GIVE_UP_MS = 10000;

export const signalRouteStart = () => window.dispatchEvent(new Event(START));
const signalRouteReady = () => window.dispatchEvent(new Event(READY));

/** Customer/trader/admin pages share one shell; they fade inside it (see PortalShell), not as a whole. */
export function sectionKey(pathname) {
  if (pathname === '/trader/onboarding') return pathname;
  const m = pathname.match(/^\/(customer|trader|admin)(\/|$)/);
  if (m) return `portal-${m[1]}`;
  if (pathname === '/request-quote') return 'portal-customer';
  return pathname;
}

/** Wrap a page; give it key={pathname} (or a section key) so each new page fades in. */
export function PageFade({ children }) {
  useEffect(() => {
    signalRouteReady();
  }, []);
  return <div className="lw-route-fade">{children}</div>;
}

/** Portal content area: the shell (sidebar, top bar) stays put while each page fades in. */
export function FadingOutlet() {
  const { pathname } = useLocation();
  return (
    <PageFade key={pathname}>
      <Outlet />
    </PageFade>
  );
}

// A plain left-click on a same-site link to another page
function navTarget(e) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const a = e.target.closest?.('a[href]');
  if (!a || a.target === '_blank' || a.hasAttribute('download')) return null;
  const url = new URL(a.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  if (url.pathname === window.location.pathname) return null; // hash or query change only
  return url;
}

export function RouteProgress() {
  const { pathname } = useLocation();
  const [phase, setPhase] = useState('idle'); // idle | run | done
  const bar = useRef(null);
  const s = useRef({ running: false, startedAt: 0, timers: [], first: true });

  const api = useRef(null);
  if (!api.current) {
    const later = (fn, ms) => s.current.timers.push(setTimeout(fn, ms));
    const clear = () => {
      s.current.timers.forEach(clearTimeout);
      s.current.timers = [];
    };
    const finish = () => {
      if (!s.current.running) return;
      s.current.running = false;
      clear();
      const wait = Math.max(0, MIN_VISIBLE_MS - (performance.now() - s.current.startedAt));
      later(() => {
        // Hold the bar where the running animation has it, then let it slide to full and fade
        const el = bar.current;
        if (el) el.style.transform = getComputedStyle(el).transform;
        setPhase('done');
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            if (el) el.style.transform = '';
          })
        );
        later(() => setPhase('idle'), 500);
      }, wait);
    };
    const start = () => {
      if (s.current.running) return;
      clear();
      s.current.running = true;
      s.current.startedAt = performance.now();
      if (bar.current) bar.current.style.transform = '';
      setPhase('idle');
      requestAnimationFrame(() => setPhase('run'));
      later(finish, GIVE_UP_MS);
    };
    api.current = { start, finish, clear };
  }

  useEffect(() => {
    const { start, finish, clear } = api.current;
    const onClick = (e) => {
      if (navTarget(e)) start();
    };
    document.addEventListener('click', onClick);
    window.addEventListener(START, start);
    window.addEventListener(READY, finish);
    return () => {
      clear();
      document.removeEventListener('click', onClick);
      window.removeEventListener(START, start);
      window.removeEventListener(READY, finish);
    };
  }, []);

  // Navigations not started by a link click (form submit, redirect, back/forward) still get a short bar.
  // This runs before the new page's PageFade effect, which then completes it.
  useEffect(() => {
    if (s.current.first) {
      s.current.first = false;
      return;
    }
    api.current.start();
  }, [pathname]);

  return (
    <div className={`lw-route-progress is-${phase}`} aria-hidden="true">
      <span ref={bar} />
    </div>
  );
}
