import { memo } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import AccountTypeBadge from '../../portals/customer/AccountTypeBadge';
import {
  BriefcaseIcon,
  CheckIcon,
  ClockIcon,
  PinIcon,
  ShieldIcon,
  StarFilledIcon,
  VerifiedSealIcon,
} from '../Icons';
import { getTraderThumb } from './searchUtils';

const SearchResultCard = memo(function SearchResultCard({ trader, isBestMatch }) {
  return (
    <article className="lw-listing-card">
      <Link
        to={`${ROUTES.TRADER_PROFILE}?id=${trader.id}`}
        className="lw-listing-media"
      >
        <img
          src={getTraderThumb(trader)}
          alt={trader.name}
          width={220}
          height={210}
          loading="lazy"
          decoding="async"
          className="lw-listing-thumb"
        />
      </Link>

      <div className="lw-listing-body">
        <div>
          <div className="lw-listing-eyebrow">
            {trader.category && (
              <span className="lw-listing-cat">{trader.category}</span>
            )}
            {isBestMatch && <span className="lw-top-badge">Best match</span>}
          </div>
          <div className="lw-listing-title-row">
            <Link
              to={`${ROUTES.TRADER_PROFILE}?id=${trader.id}`}
              className="lw-listing-name"
            >
              {trader.name}
            </Link>
            {trader.verified && (
              <span title="Verified UK Business" style={{ display: 'inline-flex' }}>
                <VerifiedSealIcon size={16} />
              </span>
            )}
            {trader.cert && <span className="lw-badge paid">{trader.cert}</span>}
            <AccountTypeBadge trader={trader} />
          </div>

          <div className="lw-listing-meta">
            {trader.reviews > 0 ? (
              <>
                <span className="lw-rating-chip">
                  <span>{trader.rating.toFixed(2)}</span>
                  <StarFilledIcon size={12} />
                </span>
                <span className="lw-review-count">
                  {trader.reviews} {trader.reviews === 1 ? 'review' : 'reviews'}
                </span>
              </>
            ) : (
              <span className="lw-new-chip">New listing</span>
            )}
            <span className="lw-meta-chip">
              <PinIcon size={16} />
              <span>
                {trader.distance} miles ({trader.area})
              </span>
            </span>
            <span className="lw-meta-chip">
              <ClockIcon size={16} />
              <span>{trader.avgReplyMins} mins avg reply</span>
            </span>
          </div>

          <p className="lw-listing-bio">{trader.bio}</p>
        </div>

        <div className="lw-listing-facts">
          <span>
            <BriefcaseIcon size={16} />
            <span>Call-out {trader.callout}</span>
          </span>
          <span>
            <ShieldIcon size={16} />
            <span>{trader.insurance || '£5M Public Liability'}</span>
          </span>
          <span>
            <CheckIcon size={16} />
            <span>Written quotes</span>
          </span>
        </div>
      </div>

      <div className="lw-listing-actions">
        <Link
          to={`/request-quote?trader=${trader.id}`}
          className={`lw-btn ${isBestMatch ? 'lw-btn-primary' : 'lw-btn-outline'}`}
        >
          Request Quote
        </Link>
        <Link
          to={`${ROUTES.TRADER_PROFILE}?id=${trader.id}`}
          className="lw-btn lw-btn-outline"
        >
          View Profile
        </Link>
      </div>
    </article>
  );
});

export default SearchResultCard;
