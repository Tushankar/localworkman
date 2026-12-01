import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/**
 * Site-wide scroll behaviour for client-side navigation:
 * - Going to a new page (link click, redirect) starts at the top.
 * - A link with a #hash scrolls to that section once it has rendered, below
 *   the sticky header, and re-aligns once after images/fonts settle.
 * - Back/forward (POP) keeps the browser's restored position.
 * - Changing only the query string (filters, tabs) does not jump.
 */

const toTop = () => window.scrollTo({ top: 0, left: 0, behavior: 'instant' });

function scrollToSection(el) {
  const header = document.querySelector('header.lw-header, .pt-topbar');
  const sticky = header && ['sticky', 'fixed'].includes(getComputedStyle(header).position);
  const offset = (sticky ? header.offsetHeight : 0) + 12;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset, left: 0, behavior: 'instant' });
}

export default function ScrollManager() {
  const { pathname, hash } = useLocation();
  const navType = useNavigationType();
  const last = useRef({ pathname, hash });

  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
  }, []);

  useLayoutEffect(() => {
    const changed = last.current.pathname !== pathname || last.current.hash !== hash;
    last.current = { pathname, hash };
    if (!changed && !hash) return undefined;
    if (navType === 'POP' && !hash) return undefined;

    if (!hash) {
      toTop();
      return undefined;
    }

    const id = decodeURIComponent(hash.slice(1));
    let tries = 0;
    let frame;
    let settle;
    let userMoved = false;
    const stop = () => {
      userMoved = true;
    };
    window.addEventListener('wheel', stop, { passive: true, once: true });
    window.addEventListener('touchstart', stop, { passive: true, once: true });
    window.addEventListener('keydown', stop, { once: true });

    const seek = () => {
      const el = document.getElementById(id);
      if (el) {
        scrollToSection(el);
        settle = setTimeout(() => {
          if (!userMoved && document.getElementById(id)) scrollToSection(document.getElementById(id));
        }, 450);
      } else if (tries++ < 40) {
        frame = requestAnimationFrame(seek);
      } else {
        toTop();
      }
    };
    seek();

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
      window.removeEventListener('keydown', stop);
    };
  }, [pathname, hash]); // eslint-disable-line react-hooks/exhaustive-deps -- navType is read at change time

  return null;
}
