import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMarketplace } from '../../hooks/useMarketplace';
import { useSearchPath } from '../../hooks/useSearchPath';
import { EXTRA_REVIEWS, INITIAL_REVIEWS } from '../../constants/homepageData';

export default function RecentActivitySection({ onShowToast }) {
  const [extraReviewsLoaded, setExtraReviewsLoaded] = useState(false);
  const { state } = useMarketplace();
  const toSearch = useSearchPath();
  // Listed businesses open a quote request; others fall back to a search by name
  const enquireHref = (biz) => {
    const trader = (state.allTraders || state.traders || []).find((t) => t.name === biz);
    return trader ? `/request-quote?trader=${trader.id}` : toSearch(biz);
  };

  const reviewsToDisplay = extraReviewsLoaded
    ? [...INITIAL_REVIEWS, ...EXTRA_REVIEWS]
    : INITIAL_REVIEWS;

  return (
    <section className="lw-section-plain" aria-label="Recent UK Reviews">
      <div className="lw-sec-head">
        <h2 className="lw-sec-title">Recent Activity</h2>
      </div>
      <div className="lw-activity-grid">
        {reviewsToDisplay.map((rev) => (
          <article key={`${rev.biz}-${rev.user}`} className="lw-activity-card">
            <div className="lw-act-head">
              <div className="lw-act-biz">
                <h3>{rev.biz}</h3>
                <p>{rev.loc}</p>
              </div>
              <Link to={enquireHref(rev.biz)} className="lw-wa-btn">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#0B6E4F"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 21l2-5.3A8.5 8.5 0 1 1 21 11.5z" />
                </svg>
                Enquire
              </Link>
            </div>
            <img
              className="lw-act-photo"
              src={rev.photo}
              alt={rev.biz}
              loading="lazy"
              decoding="async"
            />
            <div className="lw-act-review">
              <div className="lw-reviewer">
                <img
                  src={rev.avatar}
                  alt={rev.user}
                  loading="lazy"
                  decoding="async"
                />
                <div>
                  <strong>{rev.user}</strong>
                  <span>Wrote a review</span>
                </div>
              </div>
              <div className="lw-stars" aria-label="5 out of 5 stars">
                &#9733;&#9733;&#9733;&#9733;&#9733;
              </div>
              <p className="lw-act-text">{rev.text}</p>
            </div>
          </article>
        ))}
      </div>
      <div className="lw-loadmore-wrap">
        <button
          type="button"
          className="lw-loadmore-btn"
          onClick={() => {
            if (!extraReviewsLoaded) {
              setExtraReviewsLoaded(true);
              onShowToast('Loaded 3 more UK customer reviews');
            } else {
              setExtraReviewsLoaded(false);
            }
          }}
        >
          {extraReviewsLoaded ? 'Show fewer reviews' : 'Load more reviews'}
        </button>
      </div>
    </section>
  );
}
