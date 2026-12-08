import { memo, useLayoutEffect, useRef, useState } from 'react';
import { animateHeightFrom } from '../../motion';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { topGradeLabel } from '../../constants/qualifications';
import { isCompany } from '../../services/marketplaceService';
import {
  ClockIcon,
  PhoneIcon,
  PinIcon,
  StarFilledIcon,
  VerifiedSealIcon,
} from '../Icons';
import {
  FAST_REPLY_MINS,
  formatLiability,
  getTraderThumb,
  phoneHref,
} from './searchUtils';

// One row of the results list: photo with its map number, details, actions,
// then a strip of facts so rows compare at a glance.
const SearchResultCard = memo(function SearchResultCard({ trader, index, isBestMatch }) {
  const { t } = useTranslation();
  const [showPhone, setShowPhone] = useState(false);
  // Bio is clamped and the facts strip hidden until "See more", so rows stay compact
  const [expanded, setExpanded] = useState(false);
  const cardRef = useRef(null);
  const factsRef = useRef(null);
  const fromHeight = useRef(null);
  const toggleExpanded = () => {
    fromHeight.current = cardRef.current?.offsetHeight ?? null;
    setExpanded((v) => !v);
  };
  // Slide the row open or shut from the height it had before the toggle
  useLayoutEffect(() => {
    if (fromHeight.current == null) return;
    animateHeightFrom(cardRef.current, fromHeight.current, [factsRef.current]);
    fromHeight.current = null;
  }, [expanded]);
  const profileTo = `${ROUTES.TRADER_PROFILE}?id=${trader.id}`;
  const quoteTo = `${ROUTES.REQUEST_QUOTE}?trader=${trader.id}`;
  const liability = formatLiability(trader.insurance);
  const fastReply = trader.avgReplyMins <= FAST_REPLY_MINS;
  const nameId = `result-${trader.id}`;
  // Best grade our verification team approved, e.g. "Level 3 Certified"
  const grade = topGradeLabel(trader);

  return (
    <article ref={cardRef} className={`lw-result ${expanded ? 'is-expanded' : ''}`} aria-labelledby={nameId}>
      <Link to={profileTo} className="lw-result-media" tabIndex={-1} aria-hidden="true">
        <img
          src={getTraderThumb(trader)}
          alt=""
          width={96}
          height={96}
          loading="lazy"
          decoding="async"
        />
        <span className="lw-result-num">{index + 1}</span>
      </Link>

      <div className="lw-result-main">
        {/* The trader's name leads; trade and ranking sit under it */}
        <h3 className="lw-result-name" id={nameId}>
          <Link to={profileTo}>{trader.name}</Link>
          {trader.verified && (
            <span className="lw-result-seal" title="Verified UK business">
              <VerifiedSealIcon size={17} />
              <span className="visually-hidden">Verified UK business</span>
            </span>
          )}
        </h3>

        <div className="lw-result-eyebrow">
          {trader.category && <span>{trader.category}</span>}
          {isBestMatch && <span className="lw-top-badge">Best match</span>}
        </div>

        {(grade || trader.cert || trader.accountType) && (
          <div className="lw-result-tags">
            {grade && (
              <span className="lw-tag is-cert" title="Verified qualification grade">
                {grade}
              </span>
            )}
            {trader.cert && <span className="lw-tag is-cert">{trader.cert}</span>}
            {trader.accountType && (
              <span className="lw-tag">
                {t(isCompany(trader) ? 'customer.type.company' : 'customer.type.sole_trader')}
              </span>
            )}
          </div>
        )}

        <div className="lw-result-meta">
          {trader.reviews > 0 ? (
            <>
              <span className="lw-rating-chip">
                <span>{trader.rating.toFixed(2)}</span>
                <StarFilledIcon size={12} />
                <span className="visually-hidden">out of 5</span>
              </span>
              <Link to={`${profileTo}#reviews`} className="lw-result-reviews">
                {trader.reviews} {trader.reviews === 1 ? 'review' : 'reviews'}
              </Link>
            </>
          ) : (
            <span className="lw-new-chip">New listing</span>
          )}
          <span className="lw-result-loc">
            <PinIcon size={15} />
            <span>
              {trader.distance} mi, {trader.area}
            </span>
          </span>
        </div>

        {trader.bio && (
          <p className="lw-result-bio" id={`${nameId}-bio`}>
            {trader.bio}
          </p>
        )}
        <button
          type="button"
          className="lw-result-more"
          aria-expanded={expanded}
          aria-controls={`${nameId}-facts`}
          onClick={toggleExpanded}
        >
          {expanded ? 'See less' : 'See more'}
          <span className="visually-hidden"> about {trader.name}</span>
        </button>
      </div>

      <div className="lw-result-actions">
        <p className={`lw-result-reply ${fastReply ? 'is-fast' : ''}`}>
          <ClockIcon size={14} />
          <span>Replies in about {trader.avgReplyMins} min</span>
        </p>
        <Link to={quoteTo} className="lw-btn lw-btn-primary">
          Request quote
        </Link>
        <Link to={profileTo} className="lw-btn lw-btn-outline">
          View profile
        </Link>
        {trader.phone &&
          (showPhone ? (
            <a href={phoneHref(trader.phone)} className="lw-result-phone">
              <PhoneIcon size={14} />
              <span>{trader.phone}</span>
            </a>
          ) : (
            <button
              type="button"
              className="lw-result-phone"
              onClick={() => setShowPhone(true)}
            >
              <PhoneIcon size={14} />
              <span>
                Show number<span className="visually-hidden"> for {trader.name}</span>
              </span>
            </button>
          ))}
      </div>

      <dl ref={factsRef} className="lw-result-facts" id={`${nameId}-facts`} hidden={!expanded}>
        <div>
          <dt>Call-out fee</dt>
          <dd>{trader.callout || 'On request'}</dd>
        </div>
        {liability && (
          <div>
            <dt>Public liability</dt>
            <dd>{liability}</dd>
          </div>
        )}
        {trader.radius > 0 && (
          <div>
            <dt>Covers</dt>
            <dd>Up to {trader.radius} miles</dd>
          </div>
        )}
        <div>
          <dt>Quotes</dt>
          <dd>Written, free</dd>
        </div>
      </dl>
    </article>
  );
});

export default SearchResultCard;
