import {
  ARTICLES_CARDS,
  GUIDES_CARDS,
  NEWS_CARDS,
  POPULAR_SEARCHES,
  TOP_UK_CITIES,
  TRENDING_SEARCHES,
  WINTER_ESSENTIALS,
} from '../../constants/homepageData';
import { Link } from 'react-router-dom';
import { useSearchPath } from '../../hooks/useSearchPath';
import SliderSection from '../SliderSection';

function MiniCardSlider({ title, badge, subtitle, ariaLabel, items, hrefFor }) {
  return (
    <SliderSection
      title={title}
      badge={badge}
      subtitle={subtitle}
      ariaLabel={ariaLabel}
    >
      {items.map((item) => (
        <Link key={item.title} to={hrefFor(item.title)} className="lw-mini-card">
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
        </Link>
      ))}
    </SliderSection>
  );
}

function EditorialSlider({ title, ariaLabel, cards, showDocIcon, exploreTo }) {
  return (
    <SliderSection
      title={title}
      exploreLabel="Explore more"
      exploreTo={exploreTo}
      boxed={false}
      ariaLabel={ariaLabel}
    >
      {cards.map((card) => (
        <Link key={card.slug} to={`/guides/${card.slug}`} className="lw-editorial-card">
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
        </Link>
      ))}
    </SliderSection>
  );
}

export function HomeMidSliders() {
  const toSearch = useSearchPath();
  const inCity = (city) => toSearch('', { city });
  return (
    <>
      <MiniCardSlider
        title="Trending Searches Near You"
        badge="NEW"
        subtitle="Stay updated with the most requested UK trades and local services."
        ariaLabel="Trending Searches Near You"
        items={TRENDING_SEARCHES}
        hrefFor={toSearch}
      />

      <MiniCardSlider
        title="Explore Top UK Cities"
        badge="NEW"
        ariaLabel="Explore Top UK Cities"
        items={TOP_UK_CITIES}
        hrefFor={inCity}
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
              <Link to={toSearch(item.title)} className="lw-enquire-btn">
                {item.cta}
              </Link>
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
        hrefFor={toSearch}
      />
    </>
  );
}

// Cards open real article pages; "Explore more" opens the matching tab of the Guides hub
export function HomeEditorialSliders() {
  return (
    <>
      <EditorialSlider
        title="Local Workman Guides"
        ariaLabel="Local Workman guides"
        cards={GUIDES_CARDS}
        exploreTo="/guides?tab=guide"
      />

      <EditorialSlider
        title="Local Ideas"
        ariaLabel="Local ideas"
        cards={ARTICLES_CARDS}
        exploreTo="/guides?tab=idea"
      />

      <EditorialSlider
        title="Local Workman Updates"
        ariaLabel="Local Workman updates"
        cards={NEWS_CARDS}
        showDocIcon
        exploreTo="/guides?tab=update"
      />
    </>
  );
}
