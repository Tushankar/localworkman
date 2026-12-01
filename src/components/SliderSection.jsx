import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';

export default function SliderSection({
  title,
  badge,
  subtitle,
  exploreLabel,
  onExploreClick,
  boxed = true,
  ariaLabel,
  children,
}) {
  const trackRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const updateArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 6);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 6);
  }, []);

  useEffect(() => {
    updateArrows();
    window.addEventListener('resize', updateArrows);
    return () => window.removeEventListener('resize', updateArrows);
  }, [updateArrows]);

  const scrollTrack = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * (el.clientWidth * 0.78), behavior: 'smooth' });
  };

  return (
    <section
      className={boxed ? 'lw-section-box' : 'lw-section-plain'}
      aria-label={ariaLabel}
    >
      <div className="lw-sec-head">
        <div className="lw-sec-title-wrap">
          <h2 className="lw-sec-title">{title}</h2>
          {badge && <span className="lw-red-badge">{badge}</span>}
        </div>
        {exploreLabel && (
          <a
            href="#explore"
            className="lw-explore-link"
            onClick={(e) => {
              e.preventDefault();
              onExploreClick?.();
            }}
          >
            {exploreLabel} &rsaquo;
          </a>
        )}
      </div>
      {subtitle && <p className="lw-sec-sub">{subtitle}</p>}

      <div className="lw-slider-wrap">
        <button
          type="button"
          className={`lw-slider-btn prev ${!canPrev ? 'is-hidden' : ''}`}
          aria-label="Previous"
          onClick={() => scrollTrack(-1)}
        >
          <ChevronLeftIcon size={16} />
        </button>
        <div
          ref={trackRef}
          className="lw-slider-track"
          onScroll={updateArrows}
        >
          {children}
        </div>
        <button
          type="button"
          className={`lw-slider-btn next ${!canNext ? 'is-hidden' : ''}`}
          aria-label="Next"
          onClick={() => scrollTrack(1)}
        >
          <ChevronRightIcon size={16} />
        </button>
      </div>
    </section>
  );
}
