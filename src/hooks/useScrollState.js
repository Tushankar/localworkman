import { useEffect, useState } from 'react';

export function useScrollState(scrolledThreshold = 90, backTopThreshold = 360) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [showBackTop, setShowBackTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setIsScrolled(y > scrolledThreshold);
      setShowBackTop(y > backTopThreshold);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [scrolledThreshold, backTopThreshold]);

  return { isScrolled, showBackTop };
}
