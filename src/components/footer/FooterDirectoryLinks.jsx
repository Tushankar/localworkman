import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CITY_TEXT_LINKS,
  COLLECTION_TEXT_LINKS,
  FOOTER_LINK_GROUPS,
  GUIDE_TEXT_LINKS,
  LEGAL_LINKS,
  TRENDING_TEXT_LINKS,
  VERTICAL_LINKS,
} from '../../constants/homepageData';
import { SITE } from '../../constants/site';
import { portalPathFor, useMarketplace } from '../../hooks/useMarketplace';
import { useSearchPath } from '../../hooks/useSearchPath';
import { groupCategories } from '../../services/categoryService';
import { GroupGlyph } from '../CategoryGlyph';

/** A row of pipe-separated links. items: [{ label, to }] */
function PipeLinkRow({ title, items }) {
  return (
    <div className="lw-link-block">
      <h3>{title}</h3>
      <div className="lw-inline-links">
        {items.map((item, idx) => (
          <Fragment key={item.label}>
            {idx > 0 && <span className="lw-pipe">|</span>}
            <Link to={item.to}>{item.label}</Link>
          </Fragment>
        ))}
      </div>
    </div>
  );
}

export default function FooterDirectoryLinks() {
  const { rawState, currentUser } = useMarketplace();
  // Signed-in visitors see My account instead of Sign in / Create account
  const visibleLinks = (links) =>
    links
      .filter((l) => (currentUser ? !l.guestOnly : !l.memberOnly))
      .map((l) => (l.to === 'ACCOUNT' ? { ...l, to: portalPathFor(currentUser.role) } : l));
  // Tabs are the admin's category groups (Admin > Categories), in admin order
  const tabs = groupCategories(rawState);
  const [activeTab, setActiveTab] = useState(null);
  const active = tabs.find((x) => x.group.id === activeTab) || tabs[0];
  const toSearch = useSearchPath();
  const asSearch = (labels) => labels.map((label) => ({ label, to: toSearch(label) }));
  const asCities = (cities) =>
    cities.map((city) => ({ label: city, to: toSearch('', { city }) }));

  return (
    <>
      <div className="lw-tabs-section">
        <h3>Popular UK Categories</h3>
        <div className="lw-tab-buttons" role="tablist" aria-label="Popular UK Categories">
          {tabs.map(({ group }) => (
            <button
              key={group.id}
              type="button"
              role="tab"
              aria-selected={active?.group.id === group.id}
              className={`lw-tab-btn lw-has-glyph ${active?.group.id === group.id ? 'is-active' : ''}`}
              onClick={() => setActiveTab(group.id)}
            >
              <GroupGlyph group={group} size={14} />
              {group.name}
            </button>
          ))}
        </div>
        <div className="lw-tab-panel" role="tabpanel">
          {(active?.categories || []).map((cat, idx) => (
            <Fragment key={cat.id}>
              {idx > 0 && <span className="lw-pipe">|</span>}
              <Link to={toSearch(cat.name)}>{cat.name}</Link>
            </Fragment>
          ))}
        </div>
      </div>

      <PipeLinkRow title="Trending UK Searches" items={asSearch(TRENDING_TEXT_LINKS)} />
      <PipeLinkRow title="Local Workman Guides" items={GUIDE_TEXT_LINKS} />
      <PipeLinkRow title="Explore UK Collections" items={asSearch(COLLECTION_TEXT_LINKS)} />
      <PipeLinkRow title="Popular UK Towns & Cities" items={asCities(CITY_TEXT_LINKS)} />

      <div className="lw-ftr-groups">
        {FOOTER_LINK_GROUPS.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h3>{group.title}</h3>
            <ul>
              {visibleLinks(group.links).map((lnk) => (
                <li key={lnk.label}>
                  <Link to={lnk.to}>{lnk.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="lw-ftr-verticals">
        <h3>Local Workman Verticals</h3>
        <div className="lw-vertical-cols">
          {VERTICAL_LINKS.map((v) => (
            <Link key={v} to={toSearch(v)}>
              {v}
            </Link>
          ))}
        </div>
      </div>

      <div className="lw-copyright">
        <span>
          &copy; {new Date().getFullYear()} {SITE.legalName}. {SITE.jurisdiction}.
          {SITE.companyNumber && ` Company no. ${SITE.companyNumber}.`}
        </span>
        <nav className="lw-copyright-links" aria-label="Legal">
          {LEGAL_LINKS.map((doc) => (
            <Link key={doc.to} to={doc.to}>
              {doc.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
