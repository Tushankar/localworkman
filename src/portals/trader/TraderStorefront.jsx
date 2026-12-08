import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CheckIcon, FileIcon, ImageIcon, PlusIcon, ShieldIcon, TrashIcon, UploadIcon } from '../../components/Icons';
import OpenStreetMapView from '../../components/OpenStreetMapView';
import { useMarketplace } from '../../hooks/useMarketplace';
import { liveCategories } from '../../services/categoryService';
import { formatGBP } from '../../utils/formatters';
import { fmtDate } from '../../utils/time';
import { Badge, Banner, EmptyState, Field, MoneyInput, PageHead, Panel, SkeletonRows, useLoad, useUrlState } from '../../portal/ui';
import { useStickyColumns } from '../../portal/useStickyColumns';
import { DOC_TONE, KYC_TONE } from '../../constants/statusTones';
import { CategoryChecklist, CompanyFields, downscaleImage, emptyCompany, normaliseCompany, PostcodeChips, RequiredDocsChecklist, useRequiredDocs, validateCompany } from './common';
import { ACCOUNT_TYPES, isCompany, REQUIRED_DOCS } from '../../services/marketplaceService';
import { latestPacketFor, packetStage } from '../../services/enterpriseService';
import { gradeLabel } from '../../constants/qualifications';
import { CertStatusBadge, PacketStageBadge, STAGE_META } from './VerificationForm';
import '../../styles/trader-storefront.css';

const TABS = ['profile', 'business', 'services', 'trades', 'area', 'portfolio', 'credentials'];
const MAX_PHOTOS = 8;
const PROFILE_KEYS = ['name', 'bio', 'phone', 'callout', 'logo'];

// £120 rather than £120.00 on the listing; pence stay when there are any
const money = (n) => formatGBP(n).replace(/\.00$/, '');
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Local editable copy of the trader record; save sends only the section's fields */
function useDraft(trader) {
  const init = () => ({
    name: trader.name || '',
    bio: trader.bio || '',
    phone: trader.phone || '',
    callout: String(trader.callout || '').replace(/[^\d.]/g, ''),
    logo: trader.logo || '',
    services: (trader.services || []).map((s) => ({ ...s, price: String(s.price) })),
    categoryIds: trader.categoryIds || [],
    area: trader.area || '',
    postcodes: trader.postcodes || [],
    radius: trader.radius || 10,
    portfolio: trader.portfolio || [],
  });
  const [draft, setDraft] = useState(init);
  const base = useMemo(init, [trader]); // eslint-disable-line react-hooks/exhaustive-deps
  // Re-sync when the stored record changes elsewhere (another tab, admin)
  useEffect(() => setDraft(init), [trader]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = (...keys) => keys.some((k) => JSON.stringify(draft[k]) !== JSON.stringify(base[k]));
  // Put the given fields back to what is saved
  const reset = (...keys) => setDraft((d) => ({ ...d, ...Object.fromEntries(keys.map((k) => [k, base[k]])) }));
  return [draft, setDraft, dirty, reset];
}

/** Footer of every section: whether there is anything to save, Discard, then Save */
function SaveBar({ dirty, onSave, onDiscard, disabled, children }) {
  const { t } = useTranslation();
  return (
    <>
      {children}
      <span className={`tu-small ${dirty ? 'tu-warn' : 'tu-faint'}`} style={{ marginInlineEnd: 'auto' }} aria-live="polite">
        {dirty ? 'Unsaved changes' : 'All changes saved'}
      </span>
      {dirty && onDiscard && (
        <button type="button" className="lw-btn tu-btn-quiet" onClick={onDiscard}>
          Discard
        </button>
      )}
      <button type="button" className="lw-btn lw-btn-primary" disabled={disabled || !dirty} onClick={onSave}>
        {t('action.save')}
      </button>
    </>
  );
}

/** A real button that opens a hidden file picker */
function FileButton({ accept, onFile, className = 'lw-btn lw-btn-outline lw-btn-sm', children }) {
  const ref = useRef(null);
  return (
    <>
      <button type="button" className={className} onClick={() => ref.current?.click()}>
        {children}
      </button>
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="visually-hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onFile(file);
        }}
      />
    </>
  );
}

export default function TraderStorefront() {
  const { t } = useTranslation();
  const { myTrader, rawState, updateStorefront, showToast } = useMarketplace();
  const [tab, setTab] = useUrlState('tab', 'profile');
  const [draft, setDraft, dirty, reset] = useDraft(myTrader);
  const [error, setError] = useState('');
  const loading = useLoad('storefront');
  const set = (k) => (v) => setDraft((d) => ({ ...d, [k]: v }));
  const { missing } = useRequiredDocs(myTrader);
  const categories = liveCategories(rawState);
  const layoutRef = useRef(null);
  useStickyColumns(layoutRef, `${loading}-${tab}`, '.pt-app--side .pt-topbar');

  const save = (fields, label) => {
    const res = updateStorefront.silent(fields);
    if (res.ok) {
      setError('');
      showToast(`${label} saved`);
    } else setError(res.error);
  };

  const current = TABS.includes(tab) ? tab : 'profile';
  const open = (v) => {
    setTab(v);
    setError('');
  };

  // One line of state under each section name, and whether that section is complete
  const company = isCompany(myTrader);
  const namedServices = draft.services.filter((s) => s.name.trim()).length;
  const tradeNames = draft.categoryIds.map((id) => categories.find((c) => c.id === id)?.name).filter(Boolean);
  const companyDone = !company || Object.keys(validateCompany({ ...emptyCompany(), ...(myTrader.company || {}) })).length === 0;
  const dirtyBy = {
    profile: dirty(...PROFILE_KEYS),
    services: dirty('services'),
    trades: dirty('categoryIds'),
    area: dirty('area', 'postcodes', 'radius'),
    portfolio: dirty('portfolio'),
  };
  const sections = {
    profile: {
      done: !!draft.name.trim() && draft.bio.trim().length >= 60,
      status: !draft.name.trim() ? 'Add your trading name' : draft.bio.trim().length < 60 ? 'Say more about your business' : 'Name, about and price',
    },
    business: {
      done: companyDone,
      status: companyDone ? ACCOUNT_TYPES[myTrader.accountType] || ACCOUNT_TYPES.sole_trader : 'Company details to add',
      tone: companyDone ? null : 'warn',
    },
    services: { done: namedServices > 0, status: namedServices ? plural(namedServices, 'service') : 'No services listed', tone: namedServices ? null : 'warn' },
    trades: {
      done: tradeNames.length > 0,
      status: tradeNames.length ? `${tradeNames.slice(0, 2).join(', ')}${tradeNames.length > 2 ? ` and ${tradeNames.length - 2} more` : ''}` : 'No trade chosen',
      tone: tradeNames.length ? null : 'danger',
    },
    area: {
      done: draft.postcodes.length > 0,
      status: draft.postcodes.length ? `${draft.radius} miles from ${draft.postcodes[0]}` : 'No postcodes yet',
      tone: draft.postcodes.length ? null : 'warn',
    },
    portfolio: { done: draft.portfolio.length >= 4, status: `${draft.portfolio.length} of ${MAX_PHOTOS} photos` },
    credentials: {
      done: missing.length === 0,
      status: missing.length ? `${plural(missing.length, 'document')} missing` : t(`trader.kyc.${myTrader.kyc}`, myTrader.kyc),
      tone: missing.length ? 'danger' : null,
    },
  };
  const done = TABS.filter((v) => sections[v].done).length;
  const statusOf = (v) => {
    if (dirtyBy[v]) return { text: 'Unsaved changes', cls: 'tu-warn' };
    if (v === current && !sections[v].tone) return { text: 'Editing', cls: 'tu-faint' };
    const tone = sections[v].tone;
    return { text: sections[v].status, cls: tone === 'danger' ? 'tu-danger' : tone === 'warn' ? 'tu-warn' : 'tu-faint' };
  };

  return (
    <div className="tp">
      <PageHead
        title={t('nav.storefront')}
        description="How your business appears when customers search."
        actions={
          <Link to={`/trader-profile?id=${myTrader.id}`} className="lw-btn lw-btn-outline">
            {t('trader.viewPublic')}
          </Link>
        }
      />
      {missing.length > 0 && current !== 'credentials' && (
        <Banner
          tone="warn"
          title={missing.length === 1 ? `${missing[0]} is missing` : `${missing.length} required documents are missing`}
          actions={
            <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => open('credentials')}>
              Upload document
            </button>
          }
        >
          Your listing is live, but it won't show the Verified badge until we approve {missing.length === 1 ? 'this document' : 'them'}.
        </Banner>
      )}

      <div className="tu-g3" ref={layoutRef}>
        <nav className="pt-panel" aria-label="Storefront sections">
          <div className="sf-navhead">
            <div className="tu-between">
              <h2>Sections</h2>
              <span className="tu-small tu-muted tu-num">
                {done} of {TABS.length} done
              </span>
            </div>
            <div className="tu-meter" role="progressbar" aria-label="Storefront complete" aria-valuenow={done} aria-valuemin={0} aria-valuemax={TABS.length}>
              <span style={{ width: `${Math.round((done / TABS.length) * 100)}%` }} />
            </div>
          </div>
          <ul className="tu-secnav sf-secnav">
            {TABS.map((v) => {
              const st = statusOf(v);
              return (
                <li key={v}>
                  <button type="button" aria-current={current === v ? 'page' : undefined} onClick={() => open(v)}>
                    <span className="sf-sec-text">
                      <span className="sf-sec-label">{t(`trader.tab.${v}`)}</span>
                      <span className={`tu-small ${st.cls}`}>{st.text}</span>
                    </span>
                    {sections[v].done && (
                      <span className="sf-sec-done" role="img" aria-label="Done">
                        <CheckIcon size={16} />
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="tu-stack">
          {error && (
            <Banner tone="danger" title="Not saved">
              {error}
            </Banner>
          )}
          {loading ? (
            <Panel flush>
              <SkeletonRows rows={4} />
            </Panel>
          ) : (
            <>
              {current === 'profile' && (
                <ProfileTab
                  draft={draft}
                  set={set}
                  dirty={dirtyBy.profile}
                  onDiscard={() => reset(...PROFILE_KEYS)}
                  onSave={() =>
                    save(
                      { name: draft.name.trim(), bio: draft.bio.trim(), phone: draft.phone.trim(), callout: Number(draft.callout) > 0 ? `£${Number(draft.callout)}` : 'Free Quote', logo: draft.logo },
                      'Profile'
                    )
                  }
                />
              )}
              {current === 'business' && <BusinessTab trader={myTrader} onSave={(fields) => save(fields, 'Business details')} />}
              {current === 'services' && (
                <ServicesTab
                  draft={draft}
                  set={set}
                  dirty={dirtyBy.services}
                  onDiscard={() => reset('services')}
                  onSave={() =>
                    save(
                      {
                        services: draft.services.filter((s) => s.name.trim()).map((s) => ({ name: s.name.trim(), price: Math.max(0, Number(s.price) || 0) })),
                      },
                      'Services'
                    )
                  }
                />
              )}
              {current === 'trades' && (
                <Panel
                  title={t('trader.tab.trades')}
                  description="Every trade you are qualified for. The first one shows as your main trade."
                  footer={
                    <SaveBar
                      dirty={dirtyBy.trades}
                      disabled={!draft.categoryIds.length}
                      onDiscard={() => reset('categoryIds')}
                      onSave={() => save({ categoryIds: draft.categoryIds }, 'Trades')}
                    />
                  }
                >
                  <div className="tu-form">
                    <CategoryChecklist categories={categories} value={draft.categoryIds} onChange={set('categoryIds')} />
                    {!draft.categoryIds.length && (
                      <p className="pt-help is-error" style={{ margin: 0 }}>
                        Choose at least one trade to stay in search results.
                      </p>
                    )}
                  </div>
                </Panel>
              )}
              {current === 'area' && (
                <AreaTab
                  draft={draft}
                  set={set}
                  trader={myTrader}
                  locations={rawState.ukLocations}
                  dirty={dirtyBy.area}
                  onDiscard={() => reset('area', 'postcodes', 'radius')}
                  onSave={() => save({ area: draft.area.trim(), postcodes: draft.postcodes, radius: draft.radius }, 'Service area')}
                />
              )}
              {current === 'portfolio' && (
                <PortfolioTab draft={draft} set={set} dirty={dirtyBy.portfolio} onDiscard={() => reset('portfolio')} onSave={() => save({ portfolio: draft.portfolio }, 'Portfolio')} />
              )}
              {current === 'credentials' && <CredentialsTab trader={myTrader} />}
            </>
          )}
        </div>

        <ListingPreview trader={myTrader} draft={draft} docsMissing={missing.length > 0} />
      </div>
    </div>
  );
}

/** The listing card as a customer sees it in search, drawn from the unsaved draft */
function ListingPreview({ trader, draft, docsMissing }) {
  const callout = Number(draft.callout) > 0 ? `${money(Number(draft.callout))} call-out` : 'Free quote';
  const services = draft.services.filter((s) => s.name.trim()).slice(0, 3);
  return (
    <aside className="pt-panel" aria-labelledby="sf-lp">
      <div className="pt-panel-head">
        <h2 id="sf-lp">Listing preview</h2>
        <span className="tu-small tu-faint">Search results</span>
      </div>
      <div className="pt-panel-body sf-preview">
        <div className="tu-row" style={{ gap: 12, alignItems: 'flex-start' }}>
          <div className="tu-logo-box" style={{ width: 48, height: 48 }} aria-hidden="true">
            {draft.logo ? <img src={draft.logo} alt="" width="48" height="48" /> : (draft.name || '?').slice(0, 2).toUpperCase()}
          </div>
          <div style={{ display: 'grid', minWidth: 0 }}>
            <span className="tu-strong">{draft.name || 'Your trading name'}</span>
            <span className="tu-small tu-muted">{trader.category}</span>
          </div>
        </div>
        <dl className="tu-dl is-light tu-small">
          <dt>Rating</dt>
          <dd className="tu-num">
            {trader.rating ? trader.rating.toFixed(2) : 'New'}
            {trader.reviews ? <span className="tu-faint"> ({trader.reviews})</span> : null}
          </dd>
          <dt>Area</dt>
          <dd>{draft.area ? `${draft.area}, ${draft.radius} mi` : 'Not set'}</dd>
          <dt>Price</dt>
          <dd>{callout}</dd>
        </dl>
        {trader.verified && (
          <p className="tu-small tu-ok sf-verified">
            <ShieldIcon size={16} /> Verified: ID, insurance and certification
          </p>
        )}
        {!trader.verified && docsMissing && <p className="tu-small tu-warn">Verified badge hidden until your documents are approved</p>}
        {services.length > 0 && (
          <>
            <hr className="sf-hr" />
            <ul className="tu-list tu-small sf-preview-services">
              {services.map((s, i) => (
                <li key={i}>
                  <span>{s.name}</span>
                  <span className="tu-num tu-muted tu-nowrap">{Number(s.price) > 0 ? `from ${money(Number(s.price))}` : 'Quote'}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </aside>
  );
}

function ProfileTab({ draft, set, dirty, onSave, onDiscard }) {
  const { t } = useTranslation();
  const [logoErr, setLogoErr] = useState('');
  return (
    <Panel title={t('trader.tab.profile')} description="The first thing customers read about you." footer={<SaveBar dirty={dirty} onSave={onSave} onDiscard={onDiscard} />}>
      <div className="tu-form">
        <div className="tu-drop sf-logo">
          <div className="tu-logo-box" aria-hidden={!draft.logo}>
            {draft.logo ? <img src={draft.logo} alt="Company logo" width="64" height="64" /> : (draft.name || '?').slice(0, 2).toUpperCase()}
          </div>
          <div style={{ display: 'grid', gap: 2, flex: 1, minWidth: 0 }}>
            <span className="tu-strong">{t('trader.logo')}</span>
            <span className={`tu-small ${logoErr ? 'tu-danger' : 'tu-faint'}`} role={logoErr ? 'alert' : undefined}>
              {logoErr || 'Square image. Shown on your listing and invoices.'}
            </span>
          </div>
          <div className="tu-row">
            {draft.logo && (
              <button type="button" className="lw-btn tu-btn-quiet lw-btn-sm" onClick={() => set('logo')('')}>
                Remove
              </button>
            )}
            <FileButton
              accept="image/*"
              onFile={async (file) => {
                try {
                  set('logo')(await downscaleImage(file, 320));
                  setLogoErr('');
                } catch (err) {
                  setLogoErr(err.message);
                }
              }}
            >
              <UploadIcon size={14} /> {draft.logo ? 'Replace logo' : 'Upload logo'}
            </FileButton>
          </div>
        </div>
        <Field label={t('trader.tradingName')} htmlFor="sf-name">
          {(a) => <input {...a} className="lw-input" autoComplete="organization" value={draft.name} onChange={(e) => set('name')(e.target.value)} />}
        </Field>
        <Field label={t('trader.bio')} htmlFor="sf-bio" help={`${draft.bio.length} of 600 characters. Checked by moderation: phone numbers, emails and links are removed.`}>
          {(a) => <textarea {...a} className="lw-textarea" rows={5} maxLength={600} style={{ minHeight: 132 }} value={draft.bio} onChange={(e) => set('bio')(e.target.value)} />}
        </Field>
        <div className="tu-form-2">
          <Field label={t('trader.phone')} htmlFor="sf-phone" help="Shared only after a customer locks a booking.">
            {(a) => <input {...a} className="lw-input" type="tel" autoComplete="tel" inputMode="tel" value={draft.phone} onChange={(e) => set('phone')(e.target.value)} />}
          </Field>
          <Field label={t('trader.callout')} htmlFor="sf-callout" help="Leave empty or at 0 to show Free quote.">
            {(a) => <MoneyInput {...a} value={draft.callout} onChange={set('callout')} />}
          </Field>
        </div>
      </div>
    </Panel>
  );
}

function ServicesTab({ draft, set, dirty, onSave, onDiscard }) {
  const { t } = useTranslation();
  const update = (i, k, v) => set('services')(draft.services.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  return (
    <Panel
      flush
      title={t('trader.tab.services')}
      description="From-prices on your storefront. The binding price is always the quote you send in the chat."
      footer={
        <SaveBar dirty={dirty} onSave={onSave} onDiscard={onDiscard}>
          <button type="button" className="lw-btn lw-btn-outline" onClick={() => set('services')([...draft.services, { name: '', price: '' }])}>
            <PlusIcon size={16} /> Add a service
          </button>
        </SaveBar>
      }
    >
      {draft.services.length === 0 ? (
        <EmptyState title="No services listed" text="Add your most requested jobs with a from-price, like Boiler service from £89." />
      ) : (
        <div className="pt-table-wrap">
          <table className="pt-table pt-table--stack sf-services">
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col" className="sf-col-price">Price from</th>
                <th scope="col" className="sf-col-x">
                  <span className="visually-hidden">Remove</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {draft.services.map((s, i) => (
                <tr key={i}>
                  <td data-label="Service">
                    <label htmlFor={`svc-n-${i}`} className="visually-hidden">Service name</label>
                    <input id={`svc-n-${i}`} className="lw-input" value={s.name} placeholder="Combi boiler repair" onChange={(e) => update(i, 'name', e.target.value)} />
                  </td>
                  <td data-label="Price from">
                    <label htmlFor={`svc-p-${i}`} className="visually-hidden">Price from</label>
                    <MoneyInput id={`svc-p-${i}`} value={s.price} onChange={(v) => update(i, 'price', v)} />
                  </td>
                  <td data-label="" className="num">
                    <button type="button" className="pt-iconbtn" aria-label={`Remove ${s.name || 'service'}`} onClick={() => set('services')(draft.services.filter((_, j) => j !== i))}>
                      <TrashIcon size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function AreaTab({ draft, set, trader, locations, dirty, onSave, onDiscard }) {
  const { t } = useTranslation();
  const city = useMemo(() => {
    const code = (draft.postcodes[0] || '').toUpperCase();
    const hit = locations.find((l) => code && (l.tag || '').toUpperCase().includes(code));
    return hit?.city || locations[0]?.city || 'London, NW1';
  }, [draft.postcodes, locations]);
  return (
    <Panel title={t('trader.tab.area')} description="Where you work. Customers outside it do not see you in search." footer={<SaveBar dirty={dirty} onSave={onSave} onDiscard={onDiscard} />}>
      <div className="tu-form">
        <div className="tu-form-2">
          <Field label="Area on your listing" htmlFor="sf-area" help="Like Camden Town, NW1.">
            {(a) => <input {...a} className="lw-input" value={draft.area} onChange={(e) => set('area')(e.target.value)} />}
          </Field>
          <div className="pt-field">
            <label htmlFor="sf-radius">{t('trader.radius')}</label>
            <div className="tu-row sf-range">
              <input id="sf-radius" aria-describedby="sf-radius-help" type="range" min="1" max="50" value={draft.radius} onChange={(e) => set('radius')(Number(e.target.value))} />
              <output htmlFor="sf-radius" className="tu-num tu-strong">
                {draft.radius} miles
              </output>
            </div>
            <div id="sf-radius-help" className="pt-help">
              Distance from your base for radius search.
            </div>
          </div>
        </div>
        <PostcodeChips id="sf-postcodes" value={draft.postcodes} onChange={set('postcodes')} />
        <div className="sf-map" role="region" aria-label={`Map preview around ${city}`}>
          <OpenStreetMapView city={city} locations={locations} radiusMiles={draft.radius} traders={[{ ...trader, radius: draft.radius }]} selectedId={trader.id} onSelectTrader={() => {}} />
        </div>
      </div>
    </Panel>
  );
}

function PortfolioTab({ draft, set, dirty, onSave, onDiscard }) {
  const { t } = useTranslation();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const left = MAX_PHOTOS - draft.portfolio.length;

  const addFiles = async (files) => {
    const list = Array.from(files || []).slice(0, left);
    if (!list.length) return;
    setBusy(true);
    try {
      const imgs = [];
      for (const f of list) imgs.push({ id: `p-${Date.now()}-${imgs.length}`, src: await downscaleImage(f, 800), caption: '' });
      set('portfolio')([...draft.portfolio, ...imgs]);
      setErr(files.length > left ? `Only ${MAX_PHOTOS} photos fit. The rest were skipped.` : '');
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  };

  return (
    <Panel
      title={t('trader.tab.portfolio')}
      description={`Photos of finished work, up to ${MAX_PHOTOS}. The first photo leads your listing.`}
      footer={<SaveBar dirty={dirty} onSave={onSave} onDiscard={onDiscard} />}
    >
      <div className="tu-form">
        {left > 0 && (
          <label
            className="tu-drop sf-drop"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              addFiles(e.dataTransfer.files);
            }}
          >
            <ImageIcon size={20} />
            <span style={{ display: 'grid', gap: 2, flex: 1, minWidth: 0 }}>
              <span className="tu-strong">{busy ? 'Resizing photos' : 'Drop photos here or choose files'}</span>
              <span className="tu-small tu-faint">
                {left} of {MAX_PHOTOS} slots left. JPG, PNG or WebP, resized for fast loading.
              </span>
            </span>
            <span className="lw-btn lw-btn-outline lw-btn-sm" aria-hidden="true">
              <UploadIcon size={14} /> Choose files
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="visually-hidden"
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
        )}
        {err && (
          <p className="pt-help is-error" role="alert" style={{ margin: 0 }}>
            {err}
          </p>
        )}
        {draft.portfolio.length > 0 && (
          <ul className="sf-gallery">
            {draft.portfolio.map((p, i) => (
              <li key={p.id}>
                <div className="sf-gallery-img">
                  <img src={p.src} alt={p.caption || `Portfolio photo ${i + 1}`} width="240" height="180" />
                  <span className="sf-order" aria-hidden="true">
                    {i + 1}
                  </span>
                  <button type="button" className="pt-iconbtn" aria-label={`Remove photo ${i + 1}`} onClick={() => set('portfolio')(draft.portfolio.filter((x) => x.id !== p.id))}>
                    <TrashIcon size={14} />
                  </button>
                </div>
                <label htmlFor={`cap-${p.id}`} className="visually-hidden">
                  Caption for photo {i + 1}
                </label>
                <input
                  id={`cap-${p.id}`}
                  className="lw-input"
                  placeholder="Caption, like Bathroom refit, NW3"
                  value={p.caption}
                  onChange={(e) => set('portfolio')(draft.portfolio.map((x) => (x.id === p.id ? { ...x, caption: e.target.value } : x)))}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}

function BusinessTab({ trader, onSave }) {
  const { t } = useTranslation();
  const company = isCompany(trader);
  const initial = useMemo(() => ({ ...emptyCompany(), ...(trader.company || {}) }), [trader.company]);
  const [co, setCo] = useState(initial);
  const [errors, setErrors] = useState({});
  const changed = JSON.stringify(co) !== JSON.stringify(initial);
  const submit = () => {
    const e = validateCompany(co);
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) {
      document.getElementById(`bd-${first}`)?.focus();
      return;
    }
    onSave({ company: normaliseCompany(co) });
  };
  return (
    <Panel
      title={t('trader.tab.business')}
      description="Legal details printed on your VAT invoices. Customers see your trading name."
      actions={<Badge tone="info">{ACCOUNT_TYPES[trader.accountType] || ACCOUNT_TYPES.sole_trader}</Badge>}
      footer={
        company && (
          <SaveBar
            dirty={changed}
            onSave={submit}
            onDiscard={() => {
              setCo(initial);
              setErrors({});
            }}
          />
        )
      }
    >
      {company ? (
        <div className="tu-form">
          <CompanyFields value={co} onChange={setCo} errors={errors} prefix="bd" />
        </div>
      ) : (
        <div className="tu-form">
          <dl className="tu-dl">
            <dt>Account type</dt>
            <dd>{ACCOUNT_TYPES.sole_trader}</dd>
            <dt>Trading name</dt>
            <dd>{trader.name}</dd>
          </dl>
          <p className="tu-small tu-muted">
            Sole traders invoice in their own name, so there is nothing more to add here. If you incorporate as a limited company, contact support to switch account type and add admins and engineers to your team.
          </p>
        </div>
      )}
    </Panel>
  );
}

const STAGE_HINT = {
  not_started: 'Submit your ID, right-to-work, address and qualification documents to get the Verified badge and appear in search.',
  draft: 'Finish and submit your documents to start AI screening.',
  ai_flagged: 'AI screening flagged your documents. Fix the marked items and resubmit.',
  queued: 'Passed AI screening. A verification officer is reviewing your documents.',
  clarification: 'Our verification team asked for more information.',
  rejected: 'Your verification was rejected. Correct your documents and submit again.',
  verified: 'Identity, right to work and qualifications approved.',
};

function CredentialsTab({ trader }) {
  const { t } = useTranslation();
  const { rawState, uploadDocument, updateStorefront, showToast } = useMarketplace();
  const packet = latestPacketFor(rawState, trader.id);
  const stage = packetStage(packet);
  const certs = trader.certifications || [];
  const { missing } = useRequiredDocs(trader);
  const [cert, setCert] = useState(trader.cert || '');
  const [insurance, setInsurance] = useState(trader.insurance || '');
  const changed = cert.trim() !== (trader.cert || '') || insurance.trim() !== (trader.insurance || '');
  const extra = trader.documents.filter((d) => !requiredTypes(trader).includes(d.type));
  return (
    <Panel
      title={t('trader.tab.credentials')}
      description="Checked by our verification team. Approved documents earn the Verified badge."
      actions={<Badge tone={KYC_TONE[trader.kyc] || 'neutral'}>{t(`trader.kyc.${trader.kyc}`, trader.kyc)}</Badge>}
      footer={
        <SaveBar
          dirty={changed}
          onDiscard={() => {
            setCert(trader.cert || '');
            setInsurance(trader.insurance || '');
          }}
          onSave={() => {
            const res = updateStorefront({ cert: cert.trim(), insurance: insurance.trim() });
            if (res.ok) showToast('Credentials saved');
          }}
        />
      }
    >
      <div className="tu-form">
        {stage === 'verified' ? (
          <div className="tu-between" style={{ flexWrap: 'wrap', gap: 8 }}>
            <span className="tu-row" style={{ gap: 8 }}>
              <PacketStageBadge stage={stage} />
              <span className="tu-small tu-muted">{STAGE_HINT.verified}</span>
            </span>
            <Link to="/trader/verification" className="tu-link tu-small">
              View verification{packet ? ` ${packet.id}` : ''}
            </Link>
          </div>
        ) : (
          <Banner
            tone={STAGE_META[stage]?.tone === 'danger' ? 'danger' : stage === 'queued' ? 'info' : 'warn'}
            title={`Verification: ${STAGE_META[stage]?.label || 'Not submitted'}${packet ? ` (${packet.id})` : ''}`}
            actions={
              <Link to="/trader/verification" className="lw-btn lw-btn-outline lw-btn-sm">
                {stage === 'not_started' ? 'Start verification' : stage === 'queued' ? 'View status' : 'Open verification'}
              </Link>
            }
          >
            {STAGE_HINT[stage]}
          </Banner>
        )}
        <section className="sf-sub" aria-labelledby="cr-quals-h">
          <h3 id="cr-quals-h">Qualifications and grades</h3>
          {certs.length === 0 ? (
            <p className="tu-small tu-faint">None yet. Add qualifications with their grade level in Verification. Approved grades show on your listing.</p>
          ) : (
            <div className="pt-table-wrap">
              <table className="pt-table pt-table--stack">
                <thead>
                  <tr>
                    <th scope="col">Qualification</th>
                    <th scope="col">Grade</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {certs.map((c) => (
                    <tr key={c.id}>
                      <td data-label="">
                        <div className="pt-cell-title">
                          <strong>{c.title}</strong>
                          {c.issuingCollege && <span>{c.issuingCollege}</span>}
                        </div>
                      </td>
                      <td data-label="Grade">{gradeLabel(c.gradeLevel) || 'Not set'}</td>
                      <td data-label="Status">
                        <CertStatusBadge status={c.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <div className="tu-form-2">
          <Field label={t('trader.cert')} htmlFor="cr-cert" help="Shown on your listing, like Gas Safe #123456.">
            {(a) => <input {...a} className="lw-input" value={cert} onChange={(e) => setCert(e.target.value)} />}
          </Field>
          <Field label={t('trader.insurance')} htmlFor="cr-ins" help="Cover amount and insurer.">
            {(a) => <input {...a} className="lw-input" value={insurance} onChange={(e) => setInsurance(e.target.value)} />}
          </Field>
        </div>
        <section className="sf-sub" aria-labelledby="cr-docs-h">
          <h3 id="cr-docs-h">Required documents</h3>
          <p className={`tu-small ${missing.length ? 'tu-danger' : 'tu-faint'}`}>
            {missing.length ? `Still needed: ${missing.join(', ')}.` : `Everything a ${isCompany(trader) ? 'limited company' : 'sole trader'} needs is on file.`}
          </p>
          <RequiredDocsChecklist trader={trader} onUpload={(doc) => uploadDocument(doc)} />
        </section>
        {extra.length > 0 && (
          <section className="sf-sub" aria-labelledby="cr-other-h">
            <h3 id="cr-other-h">Other documents</h3>
            <ul className="tr-doclist">
              {extra.map((d) => (
                <li key={d.id}>
                  <FileIcon size={16} />
                  <span className="pt-cell-title">
                    <strong>{d.name}</strong>
                    <span>
                      {d.type}, uploaded {fmtDate(d.uploaded)}
                    </span>
                  </span>
                  <Badge tone={DOC_TONE[d.status]}>{t(`trader.doc.${d.status}`, d.status)}</Badge>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Panel>
  );
}

const requiredTypes = (trader) => REQUIRED_DOCS[trader.accountType] || REQUIRED_DOCS.sole_trader;
