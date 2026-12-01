import { Fragment, useState } from 'react';
import {
  CITY_TEXT_LINKS,
  COLLECTION_TEXT_LINKS,
  FOOTER_CATEGORY_TABS,
  GUIDE_TEXT_LINKS,
  QUICK_LINKS,
  TRENDING_TEXT_LINKS,
  VERTICAL_LINKS,
} from '../../constants/homepageData';

const TAB_NAMES = Object.keys(FOOTER_CATEGORY_TABS);

function PipeLinkRow({ title, items, onItemClick, prefix = 'lnk' }) {
  return (
    <div className="lw-link-block">
      <h3>{title}</h3>
      <div className="lw-inline-links">
        {items.map((item, idx) => (
          <Fragment key={item}>
            {idx > 0 && <span className="lw-pipe">|</span>}
            <a
              href={`#${prefix}${idx + 1}`}
              onClick={(e) => {
                e.preventDefault();
                onItemClick(item);
              }}
            >
              {item}
            </a>
          </Fragment>
        ))}
      </div>
    </div>
  );
}

export default function FooterDirectoryLinks({
  onSearchCategory,
  onSelectCity,
  onQuickLink,
  onOpenInfoModal,
}) {
  const [activeTab, setActiveTab] = useState('Accommodation');

  return (
    <>
      <div className="lw-tabs-section">
        <h3>Popular UK Categories</h3>
        <div className="lw-tab-buttons" role="tablist" aria-label="Popular UK Categories">
          {TAB_NAMES.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              className={`lw-tab-btn ${activeTab === tab ? 'is-active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="lw-tab-panel" role="tabpanel">
          {(FOOTER_CATEGORY_TABS[activeTab] || []).map((item, idx) => (
            <Fragment key={item}>
              {idx > 0 && <span className="lw-pipe">|</span>}
              <a
                href="#cat"
                onClick={(e) => {
                  e.preventDefault();
                  onSearchCategory(item);
                }}
              >
                {item}
              </a>
            </Fragment>
          ))}
        </div>
      </div>

      <PipeLinkRow
        title="Trending UK Searches"
        items={TRENDING_TEXT_LINKS}
        onItemClick={onSearchCategory}
        prefix="t"
      />
      <PipeLinkRow
        title="Explore Localworkman Guides"
        items={GUIDE_TEXT_LINKS}
        onItemClick={onSearchCategory}
        prefix="g"
      />
      <PipeLinkRow
        title="Explore UK Collections"
        items={COLLECTION_TEXT_LINKS}
        onItemClick={onSearchCategory}
        prefix="c"
      />
      <PipeLinkRow
        title="Popular UK Towns & Cities"
        items={CITY_TEXT_LINKS}
        onItemClick={onSelectCity}
        prefix="city"
      />

      <div className="lw-ftr-bottom-cols">
        <div>
          <h3>Quick Links</h3>
          <div className="lw-quick-cols">
            {QUICK_LINKS.map((lnk) => (
              <a
                key={lnk.label}
                href={lnk.href}
                onClick={(e) => onQuickLink(e, lnk)}
              >
                {lnk.label}
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3>Localworkman Verticals</h3>
          <div className="lw-vertical-cols">
            {VERTICAL_LINKS.map((v) => (
              <a
                key={v}
                href="#v"
                onClick={(e) => {
                  e.preventDefault();
                  onSearchCategory(v);
                }}
              >
                {v}
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="lw-copyright">
        &copy; 2026 Localworkman Ltd. Registered in England &amp; Wales.{' '}
        {[
          { label: 'Privacy Policy', href: '#privacy' },
          { label: 'Terms of Use', href: '#terms' },
          { label: 'Complaints', href: '#complaints' },
        ].map((doc, idx) => (
          <Fragment key={doc.label}>
            {idx > 0 && ' | '}
            <a
              href={doc.href}
              onClick={(e) => {
                e.preventDefault();
                onOpenInfoModal(
                  doc.label,
                  'Localworkman Ltd Legal & UK GDPR Compliance',
                  `Localworkman Ltd operates in full compliance with UK GDPR and the Data Protection Act 2018. Contact our London DPO desk for enquiries regarding ${doc.label}.`
                );
              }}
            >
              {doc.label}
            </a>
          </Fragment>
        ))}
      </div>
    </>
  );
}
