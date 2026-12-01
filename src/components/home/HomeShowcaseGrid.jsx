import { Link } from 'react-router-dom';
import { SHOWCASE_PANELS } from '../../constants/homepageData';
import { useSearchPath } from '../../hooks/useSearchPath';

export default function HomeShowcaseGrid() {
  const toSearch = useSearchPath();
  return (
    <section className="lw-showcase-grid" aria-label="Curated UK Services">
      {SHOWCASE_PANELS.map((panel) => (
        <div key={panel.title} className="lw-showcase-panel">
          <h2>{panel.title}</h2>
          <div className="lw-showcase-cards">
            {panel.cards.map((card) => (
              <Link key={card.label} to={toSearch(card.label)} className="lw-showcase-card">
                <div className="lw-showcase-thumb">
                  <img
                    src={card.img}
                    alt={card.alt}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <span>{card.label}</span>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
