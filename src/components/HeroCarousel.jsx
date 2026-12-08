import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSearchPath } from '../hooks/useSearchPath';
import { HERO_SLIDES, HOTKEY_TILES } from '../constants/homepageData';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';

export default function HeroCarousel() {
  const toSearch = useSearchPath();
  const [heroIndex, setHeroIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [paused]);

  const goSlide = (idx) => {
    setHeroIndex((idx + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  return (
    <section className="lw-hero-row" aria-label="Featured UK Services">
      <div className="lw-carousel">
        <div
          className="lw-carousel-track"
          style={{ transform: `translateX(-${heroIndex * 100}%)` }}
        >
          {HERO_SLIDES.map((slide) => (
            <Link
              key={slide.id}
              to={toSearch(slide.category)}
              className="lw-carousel-slide"
            >
              <img src={slide.img} alt={slide.alt} />
              <div className="lw-slide-overlay">
                <span className="lw-slide-kicker">{slide.kicker}</span>
                <h2 className="lw-slide-title">{slide.title}</h2>
                <p className="lw-slide-sub">{slide.sub}</p>
                <span className="lw-slide-cta">{slide.cta}</span>
              </div>
            </Link>
          ))}
        </div>

        <button
          type="button"
          className="lw-carousel-arrow lw-carousel-prev"
          aria-label="Previous Slide"
          onClick={() => goSlide(heroIndex - 1)}
        >
          <ChevronLeftIcon size={16} />
        </button>
        <button
          type="button"
          className="lw-carousel-arrow lw-carousel-next"
          aria-label="Next Slide"
          onClick={() => goSlide(heroIndex + 1)}
        >
          <ChevronRightIcon size={16} />
        </button>

        <div className="lw-carousel-dots">
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              className={`lw-dot ${idx === heroIndex ? 'is-active' : ''}`}
              aria-label={`Slide ${idx + 1}`}
              onClick={() => goSlide(idx)}
            />
          ))}
          <button
            type="button"
            className="lw-carousel-pause"
            aria-label={paused ? 'Play Carousel' : 'Pause Carousel'}
            onClick={() => setPaused((p) => !p)}
          >
            <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor">
              {paused ? (
                <polygon points="2,1 11,6 2,11" />
              ) : (
                <>
                  <rect x="2" y="1.5" width="3" height="9" />
                  <rect x="7" y="1.5" width="3" height="9" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {HOTKEY_TILES.map((tile) => (
        <Link
          key={tile.id}
          to={toSearch(tile.title)}
          className={`lw-hotkey-tile ${tile.className}`}
        >
          <div className="lw-hotkey-title">{tile.title}</div>
          <div className="lw-hotkey-sub">{tile.sub}</div>
          <img className="lw-hotkey-img" src={tile.img} alt={tile.alt} />
          <span className="lw-hotkey-arrow">
            <span className="lw-hotkey-explore">Explore</span>
            <ChevronRightIcon size={16} strokeWidth={2.6} />
          </span>
        </Link>
      ))}
    </section>
  );
}
