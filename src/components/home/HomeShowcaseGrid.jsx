import { SHOWCASE_PANELS } from '../../constants/homepageData';

export default function HomeShowcaseGrid({ onSearch }) {
  return (
    <section className="lw-showcase-grid" aria-label="Curated UK Services">
      {SHOWCASE_PANELS.map((panel) => (
        <div key={panel.title} className="lw-showcase-panel">
          <h2>{panel.title}</h2>
          <div className="lw-showcase-cards">
            {panel.cards.map((card) => (
              <a
                key={card.label}
                href={`#${card.label.toLowerCase().replace(/\s+/g, '-')}`}
                className="lw-showcase-card"
                onClick={(e) => {
                  e.preventDefault();
                  onSearch(card.label);
                }}
              >
                <div className="lw-showcase-thumb">
                  <img
                    src={card.img}
                    alt={card.alt}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <span>{card.label}</span>
              </a>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
