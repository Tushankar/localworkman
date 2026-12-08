import { useEffect, useState } from 'react';

/**
 * isScrolled turns on past `scrolledThreshold` but only turns off again below a lower line.
 * The sticky header shrinks when isScrolled flips on, which makes the page shorter; with a
 * single threshold the browser's scroll anchoring pulls scrollY back under it, the header
 * grows again, and the two fight (the header flickers). The gap must exceed that shrink.
 */
export function useScrollState(scrolledThreshold = 90, backTopThreshold = 360, unscrollThreshold = Math.max(0, scrolledThreshold - 60)) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [showBackTop, setShowBackTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setIsScrolled((was) => (was ? y > unscrollThreshold : y > scrolledThreshold));
      setShowBackTop(y > backTopThreshold);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [scrolledThreshold, backTopThreshold, unscrollThreshold]);

  return { isScrolled, showBackTop };
}
