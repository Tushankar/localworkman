import {
  ARTICLES_CARDS,
  GUIDES_CARDS,
  NEWS_CARDS,
  POPULAR_SEARCHES,
  TOP_UK_CITIES,
  TRENDING_SEARCHES,
  WINTER_ESSENTIALS,
} from '../../constants/homepageData';
import SliderSection from '../SliderSection';

function MiniCardSlider({ title, badge, subtitle, ariaLabel, items, onItemClick }) {
  return (
    <SliderSection
      title={title}
      badge={badge}
      subtitle={subtitle}
      ariaLabel={ariaLabel}
    >
      {items.map((item) => (
        <a
          key={item.title}
          href={`#${item.title.toLowerCase().replace(/\s+/g, '-')}`}
          className="lw-mini-card"
          onClick={(e) => {
            e.preventDefault();
            onItemClick(item.title);
          }}
        >
          <img
            src={item.img}
            alt={item.title}
            loading="lazy"
            decoding="async"
          />
          <div className="lw-mini-body">
            <h3 className="lw-mini-title">{item.title}</h3>
            <span className="lw-mini-explore">Explore &rsaquo;</span>
          </div>
        </a>
      ))}
    </SliderSection>
  );
}

function EditorialSlider({ title, ariaLabel, cards, defaultSource, showDocIcon, onExplore, onOpenArticle }) {
  return (
    <SliderSection
      title={title}
      exploreLabel="Explore more"
      onExploreClick={onExplore}
      boxed={false}
      ariaLabel={ariaLabel}
    >
      {cards.map((card) => (
        <a
          key={card.title}
          href="#editorial"
          className="lw-editorial-card"
          onClick={(e) => {
            e.preventDefault();
            onOpenArticle(card.title, card.img, card.source || defaultSource);
          }}
        >
          <img
            src={card.img}
            alt={card.alt}
            loading="lazy"
            decoding="async"
          />
          <div className="lw-editorial-body">
            <h3 className="lw-editorial-title">{card.title}</h3>
            {showDocIcon ? (
              <div className="lw-news-foot">
                <span>{card.source}</span>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#0F3C78"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <rect x="4" y="4" width="16" height="16" rx="2" />
                  <path d="M8 9h8M8 13h8M8 17h5" />
                </svg>
              </div>
            ) : (
              <span className="lw-mini-explore">Explore</span>
            )}
          </div>
        </a>
      ))}
    </SliderSection>
  );
}

export function HomeMidSliders({ onSearch, onSelectCity }) {
  return (
    <>
      <MiniCardSlider
        title="Trending Searches Near You"
        badge="NEW"
        subtitle="Stay updated with the most requested UK trades and local services."
        ariaLabel="Trending Searches Near You"
        items={TRENDING_SEARCHES}
        onItemClick={onSearch}
      />

      <MiniCardSlider
        title="Explore Top UK Cities"
        badge="NEW"
        ariaLabel="Explore Top UK Cities"
        items={TOP_UK_CITIES}
        onItemClick={onSelectCity}
      />

      <SliderSection
        title="Popular Searches"
        boxed={false}
        ariaLabel="Popular Searches"
      >
        {POPULAR_SEARCHES.map((item) => (
          <div key={item.title} className="lw-pop-card">
            <img
              src={item.img}
              alt={item.title}
              loading="lazy"
              decoding="async"
            />
            <div className="lw-pop-body">
              <h3>{item.title}</h3>
              <a
                href="#enquire"
                className="lw-enquire-btn"
                onClick={(e) => {
                  e.preventDefault();
                  onSearch(item.title);
                }}
              >
                {item.cta}
              </a>
            </div>
          </div>
        ))}
      </SliderSection>

      <MiniCardSlider
        title="Winter Essentials"
        badge="SEASONAL"
        subtitle="Browse local British suppliers for cold-weather comfort and outdoor kit."
        ariaLabel="Winter Essentials"
        items={WINTER_ESSENTIALS}
        onItemClick={onSearch}
      />
    </>
  );
}

export function HomeEditorialSliders({ onSearch, onOpenArticle }) {
  return (
    <>
      <EditorialSlider
        title="Localworkman Guides"
        ariaLabel="Localworkman Guides"
        cards={GUIDES_CARDS}
        defaultSource="Localworkman UK Guide"
        onExplore={() => onSearch('Localworkman Guides')}
        onOpenArticle={onOpenArticle}
      />

      <EditorialSlider
        title="Related Articles"
        ariaLabel="Related Articles"
        cards={ARTICLES_CARDS}
        defaultSource="Localworkman UK Guide"
        onExplore={() => onSearch('Related Articles')}
        onOpenArticle={onOpenArticle}
      />

      <EditorialSlider
        title="UK News & Insights"
        ariaLabel="UK Local Business News"
        cards={NEWS_CARDS}
        showDocIcon
        onExplore={() => onSearch('UK News & Insights')}
        onOpenArticle={onOpenArticle}
      />
    </>
  );
}
