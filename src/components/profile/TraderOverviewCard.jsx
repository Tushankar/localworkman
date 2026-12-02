import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AccountTypeBadge } from '../../portal/badges';
import { activeTeamMembers, isCompany } from '../../services/marketplaceService';
import {
  BookmarkIcon,
  BriefcaseIcon,
  ChatIcon,
  ClockIcon,
  PhoneIcon,
  PinIcon,
  ShareIcon,
  ShieldIcon,
  StarFilledIcon,
  VerifiedSealIcon,
} from '../Icons';

const DISPLAY_PHONE = '020 7946 0821';

export default function TraderOverviewCard({ trader, rawState, onShowToast }) {
  const [showPhone, setShowPhone] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleShare = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    onShowToast(`Profile link copied for ${trader.name}`);
  };

  return (
    <section className="lw-card" aria-label="Business overview">
      <div className="jd-biz-title-row">
        <h1>{trader.name}</h1>
        {trader.verified && (
          <span title="Verified UK Business" style={{ display: 'inline-flex', alignItems: 'center' }}>
            <VerifiedSealIcon size={20} />
          </span>
        )}
        <span className="lw-badge paid">{trader.cert}</span>
        <AccountTypeBadge trader={trader} />
      </div>

      <div className="jd-rating-row">
        <span className="jd-rating-pill">
          <span>{trader.rating.toFixed(2)}</span>
          <StarFilledIcon size={12} />
        </span>
        <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--color-ink)' }}>
          {trader.reviews} Verified Customer Reviews
        </span>
      </div>

      <div className="jd-meta-row">
        <span className="jd-meta-item">
          <PinIcon size={16} />
          <span>{trader.area} ({trader.distance} miles away)</span>
        </span>
        <span className="jd-meta-item">
          <ClockIcon size={16} />
          <span>
            <strong style={{ color: 'var(--color-verified)' }}>Available Today</strong>
          </span>
          <span>Replies in {trader.avgReplyMins} mins</span>
        </span>
      </div>

      {isCompany(trader) && trader.company && (
        <div className="jd-meta-row" aria-label="Business details">
          <span className="jd-meta-item">
            <BriefcaseIcon size={16} />
            <span>{trader.company.legalName}</span>
          </span>
          <span className="jd-meta-item">
            <span>Companies House no. {trader.company.companyNumber}</span>
          </span>
          <span className="jd-meta-item">
            <span>VAT registered: {trader.company.vatNumber ? 'Yes' : 'No'}</span>
          </span>
          <span className="jd-meta-item">
            <span>Team of {Math.max(1, activeTeamMembers(rawState, trader.id).length)}</span>
          </span>
        </div>
      )}

      <div className="jd-actions-bar">
        <button type="button" className="lw-btn lw-btn-outline" onClick={() => setShowPhone((p) => !p)}>
          <PhoneIcon size={16} />
          <span>{showPhone ? DISPLAY_PHONE : 'Show Phone Number'}</span>
        </button>
        <Link to={`/request-quote?trader=${trader.id}`} className="lw-btn lw-btn-outline">
          <ChatIcon size={16} />
          <span>Request Quote</span>
        </Link>
        <button
          type="button"
          className={`lw-pill-ctrl ${saved ? 'is-active' : ''}`}
          style={{ minHeight: '44px', paddingInline: 'var(--space-md)' }}
          onClick={() => {
            setSaved((s) => !s);
            onShowToast(saved ? 'Removed from saved listings' : `Saved ${trader.name}`);
          }}
        >
          <BookmarkIcon size={16} />
          <span>{saved ? 'Saved' : 'Save'}</span>
        </button>
        <button type="button" className="lw-btn lw-btn-outline" onClick={handleShare}>
          <ShareIcon size={16} />
          <span>Share</span>
        </button>
      </div>

      <dl className="jd-facts-dl">
        <div className="jd-fact-item">
          <dt>
            <BriefcaseIcon size={16} />
            <span>Standard call-out</span>
          </dt>
          <dd>{trader.callout} GBP</dd>
        </div>
        <div className="jd-fact-item">
          <dt>
            <ClockIcon size={16} />
            <span>Avg reply time</span>
          </dt>
          <dd>{trader.avgReplyMins} mins</dd>
        </div>
        <div className="jd-fact-item">
          <dt>
            <PinIcon size={16} />
            <span>Service radius</span>
          </dt>
          <dd>{trader.radius} miles</dd>
        </div>
        <div className="jd-fact-item">
          <dt>
            <ShieldIcon size={16} />
            <span>On-time rate</span>
          </dt>
          <dd>{trader.reliability}%</dd>
        </div>
      </dl>
    </section>
  );
}
