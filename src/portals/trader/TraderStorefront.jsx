import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CheckIcon, FileIcon, ImageIcon, PlusIcon, TrashIcon, UploadIcon } from '../../components/Icons';
import OpenStreetMapView from '../../components/OpenStreetMapView';
import { useMarketplace } from '../../hooks/useMarketplace';
import { liveCategories } from '../../services/categoryService';
import { formatGBP } from '../../utils/formatters';
import { fmtDate } from '../../utils/time';
import { Badge, Banner, EmptyState, MoneyInput, PageHead, Panel, SkeletonRows, useLoad, useUrlState } from '../../portal/ui';
import { useStickyColumns } from '../../portal/useStickyColumns';
import { DOC_TONE, KYC_TONE } from '../../constants/statusTones';
import { CategoryChecklist, CompanyFields, downscaleImage, emptyCompany, normaliseCompany, PostcodeChips, RequiredDocsChecklist, useRequiredDocs, validateCompany } from './common';
import { ACCOUNT_TYPES, isCompany, REQUIRED_DOCS } from '../../services/marketplaceService';
import '../../styles/trader-storefront.css';

const TABS = ['profile', 'business', 'services', 'trades', 'area', 'portfolio', 'credentials'];
const MAX_PHOTOS = 8;

/** Local editable copy of the trader record; save sends only the tab's fields */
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

/**
 * One settings row: what it is and why on the left, the control on the right.
 * Every control in the page starts on the same edge. innerLabel: the control renders its
 * own <label> (shared components), so the left side shows a plain caption instead.
 */
function SetRow({ label, help, htmlFor, optional, innerLabel = false, children }) {
  const caption = (
    <>
      {label}
      {optional && <span className="pt-label-opt"> (optional)</span>}
    </>
  );
  return (
    <div className={`sf-row ${innerLabel ? 'sf-row--inner' : ''}`}>
      <div className="sf-row-label">
        {htmlFor && !innerLabel ? <label htmlFor={htmlFor}>{caption}</label> : <span className="sf-row-caption">{caption}</span>}
        {help && <p id={htmlFor ? `${htmlFor}-help` : undefined}>{help}</p>}
      </div>
      <div className="sf-row-control">{children}</div>
    </div>
  );
}

/** Footer of every section: whether there is anything to save, then Save */
function SaveBar({ dirty, onSave, onDiscard, disabled, children }) {
  const { t } = useTranslation();
  return (
    <>
      {children}
      {dirty && onDiscard && (
        <button type="button" className="sf-linkbtn sf-discard" onClick={onDiscard}>
          Discard
        </button>
      )}
      <span className={`sf-state ${dirty ? 'is-dirty' : ''}`} aria-live="polite">
        {dirty ? 'Unsaved changes' : (
          <>
            <CheckIcon size={14} /> Up to date
          </>
        )}
      </span>
      <button type="button" className="lw-btn lw-btn-primary" disabled={disabled || !dirty} onClick={onSave}>
        {t('action.save')}
      </button>
    </>
  );
}

const describe = (id, help) => ({ id, 'aria-describedby': help ? `${id}-help` : undefined });

export default function TraderStorefront() {
  const { t } = useTranslation();
  const { myTrader, rawState, updateStorefront, showToast } = useMarketplace();
  const [tab, setTab] = useUrlState('tab', 'profile');
  const [draft, setDraft, dirty, reset] = useDraft(myTrader);
  const [error, setError] = useState('');
  const loading = useLoad('storefront');
  const set = (k) => (v) => setDraft((d) => ({ ...d, [k]: v }));
  const { missing } = useRequiredDocs(myTrader);
  const layoutRef = useRef(null);
  useStickyColumns(layoutRef, `${loading}-${tab}`);

  const save = (fields, label) => {
    const res = updateStorefront.silent(fields);
    if (res.ok) {
      setError('');
      showToast(`${label} saved`);
    } else setError(res.error);
  };

  const current = TABS.includes(tab) ? tab : 'profile';

  // A short fact beside each section name, so the state of the storefront reads at a glance
  const namedServices = draft.services.filter((s) => s.name.trim()).length;
  // What a complete storefront has; drives the meter above the section list
  const checks = [
    !!draft.name.trim(),
    draft.bio.trim().length >= 60,
    namedServices > 0,
    draft.categoryIds.length > 0,
    draft.postcodes.length > 0,
    draft.portfolio.length >= 4,
    missing.length === 0,
  ];
  const done = checks.filter(Boolean).length;

  const meta = {
    profile: dirty('name', 'bio', 'phone', 'callout', 'logo') ? { text: 'Edited', tone: 'warn' } : null,
    business: { text: isCompany(myTrader) ? 'Ltd' : 'Sole trader' },
    services: { text: String(namedServices) },
    trades: draft.categoryIds.length ? { text: String(draft.categoryIds.length) } : { text: 'None', tone: 'warn' },
    area: { text: `${draft.radius} mi` },
    portfolio: { text: `${draft.portfolio.length}/${MAX_PHOTOS}` },
    credentials: missing.length ? { text: `${missing.length} missing`, tone: 'warn' } : { text: t(`trader.kyc.${myTrader.kyc}`, myTrader.kyc), tone: myTrader.kyc === 'verified' ? 'ok' : undefined },
  };

  return (
    <>
      <PageHead
        title={t('nav.storefront')}
        description="Your public profile: what customers see before they request a quote."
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
            <button
              type="button"
              className="lw-btn lw-btn-outline lw-btn-sm"
              onClick={() => {
                setTab('credentials');
                setError('');
              }}
            >
              Upload document
            </button>
          }
        >
          Your listing is live, but it won't show the Verified badge until we approve {missing.length === 1 ? 'this document' : 'them'}.
        </Banner>
      )}
      <div className="sf-layout" ref={layoutRef}>
        <aside className="sf-side">
          <nav className="sf-navcard" aria-labelledby="sf-nav-h">
            <div className="sf-navcard-head">
              <h2 id="sf-nav-h">Sections</h2>
              <span className="sf-meter">
                <span className="sf-meter-bar" aria-hidden="true">
                  <span style={{ width: `${Math.round((done / checks.length) * 100)}%` }} />
                </span>
                {done} of {checks.length} done
              </span>
            </div>
            <ul className="sf-nav">
              {TABS.map((v) => (
                <li key={v}>
                  <button
                    type="button"
                    aria-current={current === v ? 'true' : undefined}
                    onClick={() => {
                      setTab(v);
                      setError('');
                    }}
                  >
                    <span>{t(`trader.tab.${v}`)}</span>
                    {meta[v] && <small className={meta[v].tone ? `is-${meta[v].tone}` : ''}>{meta[v].text}</small>}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <ListingPreview trader={myTrader} draft={draft} docsMissing={missing.length > 0} />
        </aside>
        <div className="sf-main">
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
              dirty={dirty('name', 'bio', 'phone', 'callout', 'logo')}
              onDiscard={() => reset('name', 'bio', 'phone', 'callout', 'logo')}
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
              dirty={dirty('services')}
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
              className="sf-section"
              title={t('trader.tab.trades')}
              description="Every trade you are qualified for. The first one shows as your main trade."
              footer={
                <SaveBar
                  dirty={dirty('categoryIds')}
                  disabled={!draft.categoryIds.length}
                  onDiscard={() => reset('categoryIds')}
                  onSave={() => save({ categoryIds: draft.categoryIds }, 'Trades')}
                />
              }
            >
              <CategoryChecklist categories={liveCategories(rawState)} value={draft.categoryIds} onChange={set('categoryIds')} />
              {!draft.categoryIds.length && <p className="pt-help is-error">Choose at least one trade to stay in search results.</p>}
            </Panel>
          )}
          {current === 'area' && (
            <AreaTab
              draft={draft}
              set={set}
              trader={myTrader}
              locations={rawState.ukLocations}
              dirty={dirty('area', 'postcodes', 'radius')}
              onDiscard={() => reset('area', 'postcodes', 'radius')}
              onSave={() => save({ area: draft.area.trim(), postcodes: draft.postcodes, radius: draft.radius }, 'Service area')}
            />
          )}
          {current === 'portfolio' && (
            <PortfolioTab draft={draft} set={set} dirty={dirty('portfolio')} onDiscard={() => reset('portfolio')} onSave={() => save({ portfolio: draft.portfolio }, 'Portfolio')} />
          )}
          {current === 'credentials' && <CredentialsTab trader={myTrader} />}
        </>
      )}
        </div>
      </div>
    </>
  );
}

/** The listing card as a customer sees it in search, drawn from the unsaved draft */
function ListingPreview({ trader, draft, docsMissing }) {
  const callout = Number(draft.callout) > 0 ? `${formatGBP(Number(draft.callout))} call-out` : 'Free quote';
  const services = draft.services.filter((s) => s.name.trim()).slice(0, 3);
  return (
    <section className="sf-preview" aria-labelledby="sf-preview-h">
      <div className="sf-preview-head">
        <h2 id="sf-preview-h">Listing preview</h2>
        <span>Updates as you type</span>
      </div>
      <div className="sf-card">
        <div className="sf-card-head">
          <div className="tr-logo sf-card-logo">{draft.logo ? <img src={draft.logo} alt="" width="44" height="44" /> : <span>{(draft.name || '?').slice(0, 2).toUpperCase()}</span>}</div>
          <div className="sf-card-title">
            <strong>{draft.name || 'Your trading name'}</strong>
            <span>{trader.category}</span>
          </div>
        </div>
        <dl className="sf-card-facts">
          <div>
            <dt>Rating</dt>
            <dd>
              {trader.rating ? trader.rating.toFixed(2) : 'New'}
              {trader.reviews ? <small> ({trader.reviews})</small> : null}
            </dd>
          </div>
          <div>
            <dt>Area</dt>
            <dd>{draft.area || 'Not set'}</dd>
          </div>
          <div>
            <dt>Price</dt>
            <dd>{callout}</dd>
          </div>
        </dl>
        {trader.verified && (
          <p className="sf-card-verified">
            <CheckIcon size={14} /> Verified: ID, insurance and certification
          </p>
        )}
        {!trader.verified && docsMissing && <p className="sf-card-pending">Verified badge hidden until your documents are approved</p>}
        {services.length > 0 && (
          <ul className="sf-card-services">
            {services.map((s, i) => (
              <li key={i}>
                <span>{s.name}</span>
                <b>{Number(s.price) > 0 ? formatGBP(Number(s.price)) : 'Quote'}</b>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function ProfileTab({ draft, set, dirty, onSave, onDiscard }) {
  const { t } = useTranslation();
  const [logoErr, setLogoErr] = useState('');
  return (
    <Panel
      className="sf-section"
      title={t('trader.tab.profile')}
      description="The name, words and price customers read first."
      footer={<SaveBar dirty={dirty} onSave={onSave} onDiscard={onDiscard} />}
    >
      <SetRow label={t('trader.logo')} help="Square image. Shown on your listing and invoices.">
        <div className="sf-logo">
          <div className="tr-logo">{draft.logo ? <img src={draft.logo} alt="Company logo" width="56" height="56" /> : <span>{draft.name.slice(0, 2).toUpperCase()}</span>}</div>
          <label className="lw-btn lw-btn-outline lw-btn-sm tr-file">
            <UploadIcon size={14} /> {draft.logo ? 'Replace' : 'Upload logo'}
            <input
              type="file"
              accept="image/*"
              className="visually-hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                try {
                  set('logo')(await downscaleImage(file, 320));
                  setLogoErr('');
                } catch (err) {
                  setLogoErr(err.message);
                }
              }}
            />
          </label>
          {draft.logo && (
            <button type="button" className="sf-linkbtn" onClick={() => set('logo')('')}>
              Remove
            </button>
          )}
        </div>
        {logoErr && <p className="pt-help is-error" role="alert">{logoErr}</p>}
      </SetRow>
      <SetRow label={t('trader.tradingName')} htmlFor="sf-name">
        <input {...describe('sf-name')} className="lw-input" autoComplete="organization" value={draft.name} onChange={(e) => set('name')(e.target.value)} />
      </SetRow>
      <SetRow label={t('trader.bio')} htmlFor="sf-bio" help="Checked by moderation. Phone numbers, emails and links are removed.">
        <textarea {...describe('sf-bio', true)} className="lw-textarea" rows={4} maxLength={600} value={draft.bio} onChange={(e) => set('bio')(e.target.value)} />
        <span className="sf-count">{draft.bio.length} / 600</span>
      </SetRow>
      <SetRow label={t('trader.phone')} htmlFor="sf-phone" help="Shared only after a customer locks a booking.">
        <input {...describe('sf-phone', true)} className="lw-input sf-w-md" type="tel" autoComplete="tel" value={draft.phone} onChange={(e) => set('phone')(e.target.value)} />
      </SetRow>
      <SetRow label={t('trader.callout')} htmlFor="sf-callout" help="Leave at 0 to show Free quote.">
        <div className="sf-w-sm">
          <MoneyInput {...describe('sf-callout', true)} value={draft.callout} onChange={set('callout')} />
        </div>
      </SetRow>
    </Panel>
  );
}

function ServicesTab({ draft, set, dirty, onSave, onDiscard }) {
  const { t } = useTranslation();
  const update = (i, k, v) => set('services')(draft.services.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  return (
    <Panel
      flush
      className="sf-section"
      title={t('trader.tab.services')}
      description="From-prices on your storefront. The binding price is always the quote you send in the chat."
      footer={
        <SaveBar dirty={dirty} onSave={onSave} onDiscard={onDiscard}>
          <button type="button" className="lw-btn lw-btn-outline sf-foot-start" onClick={() => set('services')([...draft.services, { name: '', price: '' }])}>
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
    <Panel className="sf-section" title={t('trader.tab.area')} description="Where you work. Customers outside it do not see you in search." footer={<SaveBar dirty={dirty} onSave={onSave} onDiscard={onDiscard} />}>
      <SetRow label="Area on your listing" htmlFor="sf-area" help="Like Camden Town, NW1.">
        <input {...describe('sf-area', true)} className="lw-input sf-w-md" value={draft.area} onChange={(e) => set('area')(e.target.value)} />
      </SetRow>
      <SetRow label={t('trader.servicePostcodes')} innerLabel help="Postcode districts, the first half only.">
        <PostcodeChips id="sf-postcodes" value={draft.postcodes} onChange={set('postcodes')} />
      </SetRow>
      <SetRow label={t('trader.radius')} htmlFor="sf-radius" help="Distance from your base for radius search.">
        <div className="sf-range">
          <input {...describe('sf-radius', true)} type="range" className="tr-range" min="1" max="50" value={draft.radius} onChange={(e) => set('radius')(Number(e.target.value))} />
          <output htmlFor="sf-radius" className="pt-num">{draft.radius} miles</output>
        </div>
      </SetRow>
      <div className="tr-map sf-map" aria-label={`Map preview around ${city}`}>
        <OpenStreetMapView city={city} locations={locations} radiusMiles={draft.radius} traders={[{ ...trader, radius: draft.radius }]} selectedId={trader.id} onSelectTrader={() => {}} />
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
      className="sf-section"
      title={t('trader.tab.portfolio')}
      description={`Photos of finished work, up to ${MAX_PHOTOS}. The first photo leads your listing.`}
      footer={<SaveBar dirty={dirty} onSave={onSave} onDiscard={onDiscard} />}
    >
      {left > 0 && (
        <label
          className="pt-drop sf-drop"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            addFiles(e.dataTransfer.files);
          }}
        >
          <ImageIcon size={20} />
          <span className="sf-drop-text">
            <strong>{busy ? 'Resizing…' : 'Drop photos here or choose files'}</strong>
            <span>
              {left} of {MAX_PHOTOS} slots left. JPG, PNG or WebP, resized for fast loading.
            </span>
          </span>
          <span className="lw-btn lw-btn-outline lw-btn-sm" aria-hidden="true">
            <UploadIcon size={14} /> Choose
          </span>
          <input type="file" accept="image/*" multiple className="visually-hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
        </label>
      )}
      {err && <p className="pt-help is-error" role="alert">{err}</p>}
      {draft.portfolio.length > 0 && (
        <ul className="tr-gallery sf-gallery">
          {draft.portfolio.map((p, i) => (
            <li key={p.id}>
              <div className="tr-gallery-img">
                <img src={p.src} alt={p.caption || `Portfolio photo ${i + 1}`} width="240" height="180" />
                <span className="sf-order" aria-hidden="true">{i + 1}</span>
                <button type="button" className="pt-iconbtn" aria-label={`Remove photo ${i + 1}`} onClick={() => set('portfolio')(draft.portfolio.filter((x) => x.id !== p.id))}>
                  <TrashIcon size={14} />
                </button>
              </div>
              <label htmlFor={`cap-${p.id}`} className="visually-hidden">Caption for photo {i + 1}</label>
              <input id={`cap-${p.id}`} className="lw-input" placeholder="Caption, like Bathroom refit, NW3" value={p.caption} onChange={(e) => set('portfolio')(draft.portfolio.map((x) => (x.id === p.id ? { ...x, caption: e.target.value } : x)))} />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function BusinessTab({ trader, onSave }) {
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
      className="sf-section"
      title="Business details"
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
        <div className="pt-form sf-company">
          <CompanyFields value={co} onChange={setCo} errors={errors} prefix="bd" />
        </div>
      ) : (
        <>
          <SetRow label="Account type">
            <p className="sf-value">{ACCOUNT_TYPES.sole_trader}</p>
          </SetRow>
          <SetRow label="Trading name">
            <p className="sf-value">{trader.name}</p>
          </SetRow>
          <p className="sf-note">
            Sole traders invoice in their own name, so there is nothing more to add here. If you incorporate as a limited company, contact support to switch account type and add admins and engineers to your team.
          </p>
        </>
      )}
    </Panel>
  );
}

function CredentialsTab({ trader }) {
  const { t } = useTranslation();
  const { uploadDocument, updateStorefront, showToast } = useMarketplace();
  const { missing } = useRequiredDocs(trader);
  const [cert, setCert] = useState(trader.cert || '');
  const [insurance, setInsurance] = useState(trader.insurance || '');
  const changed = cert.trim() !== (trader.cert || '') || insurance.trim() !== (trader.insurance || '');
  const extra = trader.documents.filter((d) => !requiredTypes(trader).includes(d.type));
  return (
    <Panel
      className="sf-section"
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
      <SetRow label={t('trader.cert')} htmlFor="cr-cert" help="Shown on your listing, like Gas Safe #123456.">
        <input {...describe('cr-cert', true)} className="lw-input" value={cert} onChange={(e) => setCert(e.target.value)} />
      </SetRow>
      <SetRow label={t('trader.insurance')} htmlFor="cr-ins" help="Cover amount and insurer.">
        <input {...describe('cr-ins', true)} className="lw-input" value={insurance} onChange={(e) => setInsurance(e.target.value)} />
      </SetRow>
      <SetRow
        label="Required documents"
        help={missing.length ? `Still needed: ${missing.join(', ')}.` : `Everything a ${isCompany(trader) ? 'limited company' : 'sole trader'} needs is on file.`}
      >
        <RequiredDocsChecklist trader={trader} onUpload={(doc) => uploadDocument(doc)} />
      </SetRow>
      {extra.length > 0 && (
        <SetRow label="Other documents">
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
        </SetRow>
      )}
    </Panel>
  );
}

const requiredTypes = (trader) => REQUIRED_DOCS[trader.accountType] || REQUIRED_DOCS.sole_trader;
