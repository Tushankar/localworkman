import { useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import '../styles/route-transition.css';

/*
 * Page-change motion, the same everywhere: the content of the current page fades out,
 * then the new page's content fades in. The site header and the top banner stay still,
 * and in the portals the sidebar and top bar stay still (only the page area fades).
 * Opacity only, never a transform, so fixed modals and the sticky Leads columns are unaffected.
 */

const LEAVE_MS = 160;
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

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

// A plain left-click on a same-site link to another page that nothing else has handled
function navTarget(e) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const a = e.target.closest?.('a[href]');
  if (!a || a.target === '_blank' || a.hasAttribute('download')) return null;
  const url = new URL(a.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  if (url.pathname === window.location.pathname) return null; // hash or query change only
  return url;
}

/**
 * Lets the current page fade out before a link navigates. Back/forward and buttons that
 * navigate in code skip the fade-out; every new page still fades in.
 */
export function PageTransitions() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const here = useRef(pathname);
  const timer = useRef(0);

  useEffect(() => {
    here.current = pathname;
    // A wrapper the router kept (same page instance) must not stay faded out
    document.querySelectorAll('.lw-route-fade.is-leaving').forEach((el) => el.classList.remove('is-leaving'));
  }, [pathname]);

  useEffect(() => {
    const onClick = (e) => {
      const url = navTarget(e);
      if (!url || reducedMotion()) return;
      const wrappers = document.querySelectorAll('.lw-route-fade');
      if (!wrappers.length) return;
      // Inside the same portal only the page area fades; otherwise the whole page content
      const samePortal = sectionKey(url.pathname) === sectionKey(here.current);
      const leaving = samePortal ? wrappers[wrappers.length - 1] : wrappers[0];
      e.preventDefault(); // the router's Link sees this and leaves the navigation to us
      clearTimeout(timer.current);
      leaving.classList.add('is-leaving');
      timer.current = setTimeout(() => navigate(url.pathname + url.search + url.hash), LEAVE_MS);
    };
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      clearTimeout(timer.current);
    };
  }, [navigate]);

  return null;
}
