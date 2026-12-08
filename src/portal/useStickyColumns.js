// Side-by-side columns that never leave a gap: whichever column is shorter
// holds still while the taller one scrolls. A column that fits the window
// sticks under the top bar; one taller than the window scrolls with the page
// until its last item is in view, then holds there. Stacked columns (phone)
// are left alone.

import { useEffect } from 'react';

const GAP = 16;

const PORTAL_TOPBAR = '.pt-app--top .pt-topbar';

function topbarHeight(selector) {
  if (!selector) return 0;
  const bar = document.querySelector(selector);
  return bar ? bar.getBoundingClientRect().height : 0;
}

function findScrollParent(el) {
  let cur = el?.parentElement;
  while (cur && cur !== document.documentElement) {
    const oy = getComputedStyle(cur).overflowY;
    if (oy === 'auto' || oy === 'scroll') return cur;
    cur = cur.parentElement;
  }
  return null;
}

/**
 * @param {React.RefObject<HTMLElement>} ref container whose direct children are the columns (optional)
 * @param {unknown} key re-measure when this changes, e.g. once a loading skeleton gives way to the columns
 * @param {string} [barSelector] the sticky bar the columns sit under; public pages pass '.lw-header'
 */
export function useStickyColumns(ref, key, barSelector = PORTAL_TOPBAR) {
  useEffect(() => {
    const root = document.documentElement;
    const container = ref?.current;
    let frame = 0;

    const apply = () => {
      frame = 0;
      const bar = barSelector ? document.querySelector(barSelector) : null;
      const scroller = findScrollParent(container);
      const barOutsideScroller = Boolean(scroller && bar && !scroller.contains(bar));
      const offset = (barOutsideScroller ? 0 : topbarHeight(barSelector)) + GAP;
      root.style.setProperty('--cu-sticky-top', `${Math.round(offset)}px`);
      if (!container) return;
      const cols = [...container.children].filter((el) => el.offsetParent !== null);
      // Side by side when no two columns share a left edge (stacked columns all do).
      // Not offsetTop: a column that is already stuck reports its stuck position,
      // which made a re-measure mid-scroll think the layout had stacked and unstick it.
      const lefts = cols.map((c) => Math.round(c.getBoundingClientRect().left));
      const sideBySide = cols.length > 1 && new Set(lefts).size === cols.length;
      const view = window.innerHeight;
      cols.forEach((col) => {
        if (!sideBySide) {
          col.style.position = '';
          col.style.top = '';
          col.style.alignSelf = '';
          return;
        }
        const h = col.getBoundingClientRect().height;
        const top = h + offset + GAP <= view ? offset : view - h - GAP;
        col.style.position = 'sticky';
        col.style.top = `${Math.round(top)}px`;
        col.style.alignSelf = 'flex-start';
      });
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };

    apply();
    const ro = new ResizeObserver(schedule);
    if (container) [...container.children].forEach((c) => ro.observe(c));
    const bar = document.querySelector(barSelector);
    if (bar) ro.observe(bar);
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener('resize', schedule);
      if (container) {
        [...container.children].forEach((col) => {
          col.style.position = '';
          col.style.top = '';
          col.style.alignSelf = '';
        });
      }
    };
  }, [ref, key, barSelector]);
}
