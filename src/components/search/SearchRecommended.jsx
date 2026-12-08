import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { recommendationHeadline } from '../../services/aiMatchService';
import { StarFilledIcon } from '../Icons';

export const RECOMMENDED_SLOTS = 3;

/**
 * Up to three ad-style slots (spec 4.1): admin-promoted providers first, then
 * the best AI scores. `list` items carry `ai` from scoreWithPolicy.
 */
export function pickRecommended(list, slots = RECOMMENDED_SLOTS) {
  const byScore = (a, b) => (b.ai?.pct || 0) - (a.ai?.pct || 0);
  const promoted = list.filter((tr) => tr.boost).sort(byScore);
  const rest = list.filter((tr) => !tr.boost).sort(byScore);
  return [...promoted, ...rest].slice(0, slots);
}

// The service returns "Lead: part • part"; the lead becomes the slot label instead
const reasonOf = (trader, ai, index) => {
  const line = recommendationHeadline(trader, ai, index);
  const cut = line.indexOf(': ');
  return cut >= 0 ? line.slice(cut + 2) : line;
};

export default function SearchRecommended({ items }) {
  const firstOrganic = items.findIndex((tr) => !tr.boost);
  return (
    <section className="dv-reco" aria-labelledby="dvRecoTitle">
      <header className="dv-reco-head">
        <h2 id="dvRecoTitle">Recommended for this search</h2>
        <span className="dv-reco-note">Promoted listings are marked</span>
      </header>
      <ol className="dv-reco-list">
        {items.map((tr, i) => {
          const label = tr.boost ? 'Promoted' : i === firstOrganic ? 'AI top pick' : 'Recommended';
          const profileTo = `${ROUTES.TRADER_PROFILE}?id=${tr.id}`;
          return (
            <li key={tr.id} className="dv-reco-item">
              <div className="dv-reco-main">
                <div className="dv-reco-title">
                  <span className={`dv-tag ${tr.boost ? 'is-promoted' : 'is-reco'}`}>{label}</span>
                  <Link to={profileTo} className="dv-reco-name">
                    {tr.name}
                  </Link>
                  {tr.category && <span className="dv-reco-cat">{tr.category}</span>}
                </div>
                <p className="dv-reco-reason">{reasonOf(tr, tr.ai, i)}</p>
              </div>
              <div className="dv-reco-side">
                {tr.reviews > 0 ? (
                  <span className="dv-reco-rating">
                    <span className="lw-rating-chip">
                      <span>{tr.rating.toFixed(1)}</span>
                      <StarFilledIcon size={11} />
                      <span className="visually-hidden">out of 5</span>
                    </span>
                    <span className="dv-reco-reviews">({tr.reviews})</span>
                  </span>
                ) : (
                  <span className="dv-reco-reviews">New listing</span>
                )}
                <Link to={`${ROUTES.REQUEST_QUOTE}?trader=${tr.id}`} className="lw-btn lw-btn-outline lw-btn-sm">
                  Request quote<span className="visually-hidden"> from {tr.name}</span>
                </Link>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
