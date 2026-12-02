import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { FileIcon, ImageIcon, PlusIcon, TrashIcon, UploadIcon } from '../../components/Icons';
import OpenStreetMapView from '../../components/OpenStreetMapView';
import { useMarketplace } from '../../hooks/useMarketplace';
import { liveCategories } from '../../services/categoryService';
import { fmtDate } from '../../utils/time';
import { Badge, Banner, EmptyState, Field, MoneyInput, PageHead, Panel, SkeletonRows, Tabs, useLoad, useUrlState } from '../../portal/ui';
import { DOC_TONE, KYC_TONE } from '../../constants/statusTones';
import { CategoryChecklist, CompanyFields, downscaleImage, emptyCompany, normaliseCompany, PostcodeChips, RequiredDocsChecklist, useRequiredDocs, validateCompany } from './common';
import { ACCOUNT_TYPES, isCompany, REQUIRED_DOCS } from '../../services/marketplaceService';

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
  // Re-sync when the stored record changes elsewhere (another tab, admin)
  useEffect(() => setDraft(init), [trader]); // eslint-disable-line react-hooks/exhaustive-deps
  return [draft, setDraft];
}

export default function TraderStorefront() {
  const { t } = useTranslation();
  const { myTrader, rawState, updateStorefront, showToast } = useMarketplace();
  const [tab, setTab] = useUrlState('tab', 'profile');
  const [draft, setDraft] = useDraft(myTrader);
  const [error, setError] = useState('');
  const loading = useLoad('storefront');
  const set = (k) => (v) => setDraft((d) => ({ ...d, [k]: v }));

  const save = (fields, label) => {
    const res = updateStorefront.silent(fields);
    if (res.ok) {
      setError('');
      showToast(`${label} saved`);
    } else setError(res.error);
  };

  const current = TABS.includes(tab) ? tab : 'profile';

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
      <Tabs label="Storefront sections" value={current} onChange={(v) => { setTab(v); setError(''); }} tabs={TABS.map((v) => ({ value: v, label: t(`trader.tab.${v}`) }))} />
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
              description="Choose every trade you are qualified for. The first one is shown as your main trade."
              footer={
                <button type="button" className="lw-btn lw-btn-primary" disabled={!draft.categoryIds.length} onClick={() => save({ categoryIds: draft.categoryIds }, 'Trades')}>
                  {t('action.save')}
                </button>
              }
            >
              <CategoryChecklist categories={liveCategories(rawState)} value={draft.categoryIds} onChange={set('categoryIds')} />
              {!draft.categoryIds.length && <p className="pt-help is-error">Choose at least one trade to stay in search results.</p>}
            </Panel>
          )}
          {current === 'area' && <AreaTab draft={draft} set={set} trader={myTrader} locations={rawState.ukLocations} onSave={() => save({ area: draft.area.trim(), postcodes: draft.postcodes, radius: draft.radius }, 'Service area')} />}
          {current === 'portfolio' && <PortfolioTab draft={draft} set={set} onSave={() => save({ portfolio: draft.portfolio }, 'Portfolio')} />}
          {current === 'credentials' && <CredentialsTab trader={myTrader} />}
        </>
      )}
    </>
  );
}

function ProfileTab({ draft, set, onSave }) {
  const { t } = useTranslation();
  const [logoErr, setLogoErr] = useState('');
  return (
    <Panel title={t('trader.tab.profile')} footer={<button type="button" className="lw-btn lw-btn-primary" onClick={onSave}>{t('action.save')}</button>}>
      <div className="pt-form">
        <div className="tr-logo-row">
          <div className="tr-logo">{draft.logo ? <img src={draft.logo} alt="Company logo" width="72" height="72" /> : <span>{draft.name.slice(0, 2).toUpperCase()}</span>}</div>
          <div className="pt-field">
            <span className="pt-label">{t('trader.logo')}</span>
            <div className="pt-row">
              <label className="lw-btn lw-btn-outline tr-file">
                <UploadIcon size={16} /> {draft.logo ? 'Replace logo' : 'Upload logo'}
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
                <button type="button" className="lw-btn pt-btn-ghost" onClick={() => set('logo')('')}>
                  Remove
                </button>
              )}
            </div>
            <div className={`pt-help ${logoErr ? 'is-error' : ''}`}>{logoErr}</div>
          </div>
        </div>
        <Field label={t('trader.tradingName')} htmlFor="sf-name">
          {(a) => <input {...a} className="lw-input" autoComplete="organization" value={draft.name} onChange={(e) => set('name')(e.target.value)} />}
        </Field>
        <Field label={t('trader.bio')} help="Checked by AI moderation. Phone numbers, emails and links are not allowed here." htmlFor="sf-bio">
          {(a) => <textarea {...a} className="lw-textarea" rows={5} value={draft.bio} onChange={(e) => set('bio')(e.target.value)} />}
        </Field>
        <div className="pt-form-row">
          <Field label={t('trader.phone')} help="Shared with customers only after they lock a booking." htmlFor="sf-phone">
            {(a) => <input {...a} className="lw-input" type="tel" autoComplete="tel" value={draft.phone} onChange={(e) => set('phone')(e.target.value)} />}
          </Field>
          <Field label={t('trader.callout')} help="0 shows as Free quote." htmlFor="sf-callout">
            {(a) => <MoneyInput {...a} value={draft.callout} onChange={set('callout')} />}
          </Field>
        </div>
      </div>
    </Panel>
  );
}

function ServicesTab({ draft, set, onSave }) {
  const { t } = useTranslation();
  const update = (i, k, v) => set('services')(draft.services.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  return (
    <Panel
      flush
      title={t('trader.tab.services')}
      description="Starting prices shown on your storefront. Your binding price is always the one you send in the chat."
      footer={
        <>
          <button type="button" className="lw-btn lw-btn-outline" onClick={() => set('services')([...draft.services, { name: '', price: '' }])}>
            <PlusIcon size={16} /> Add a service
          </button>
          <button type="button" className="lw-btn lw-btn-primary" onClick={onSave}>
            {t('action.save')}
          </button>
        </>
      }
    >
      {draft.services.length === 0 ? (
        <EmptyState title="No services listed" text="Add your most requested jobs with a from-price, like Boiler service from £89." />
      ) : (
        <div className="pt-table-wrap">
          <table className="pt-table pt-table--stack">
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col" style={{ width: 180 }}>Price from</th>
                <th scope="col" className="num" style={{ width: 60 }}>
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

function AreaTab({ draft, set, trader, locations, onSave }) {
  const { t } = useTranslation();
  const city = useMemo(() => {
    const code = (draft.postcodes[0] || '').toUpperCase();
    const hit = locations.find((l) => code && (l.tag || '').toUpperCase().includes(code));
    return hit?.city || locations[0]?.city || 'London, NW1';
  }, [draft.postcodes, locations]);
  return (
    <Panel title={t('trader.tab.area')} footer={<button type="button" className="lw-btn lw-btn-primary" onClick={onSave}>{t('action.save')}</button>}>
      <div className="pt-grid pt-grid--2" style={{ alignItems: 'start' }}>
        <div className="pt-form">
          <Field label="Area shown on your listing" help="Like Camden Town, NW1." htmlFor="sf-area">
            {(a) => <input {...a} className="lw-input" value={draft.area} onChange={(e) => set('area')(e.target.value)} />}
          </Field>
          <PostcodeChips id="sf-postcodes" value={draft.postcodes} onChange={set('postcodes')} />
          <div className="pt-field">
            <label htmlFor="sf-radius">
              {t('trader.radius')}: <span className="pt-num">{draft.radius}</span> miles
            </label>
            <input id="sf-radius" type="range" className="tr-range" min="1" max="50" value={draft.radius} onChange={(e) => set('radius')(Number(e.target.value))} />
            <div className="pt-help">Customers further than this will not see you in radius search.</div>
          </div>
        </div>
        <div className="tr-map" aria-label={`Map preview around ${city}`}>
          <OpenStreetMapView city={city} locations={locations} radiusMiles={draft.radius} traders={[{ ...trader, radius: draft.radius }]} selectedId={trader.id} onSelectTrader={() => {}} />
        </div>
      </div>
    </Panel>
  );
}

function PortfolioTab({ draft, set, onSave }) {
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
      description={`Photos of finished work, up to ${MAX_PHOTOS}. Resized for fast loading.`}
      footer={<button type="button" className="lw-btn lw-btn-primary" onClick={onSave}>{t('action.save')}</button>}
    >
      {left > 0 && (
        <label
          className="pt-drop"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            addFiles(e.dataTransfer.files);
          }}
        >
          <ImageIcon size={24} />
          <strong>{busy ? 'Resizing…' : 'Drop photos here or choose files'}</strong>
          <span>
            {left} of {MAX_PHOTOS} slots left. JPG, PNG or WebP.
          </span>
          <input type="file" accept="image/*" multiple className="visually-hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
        </label>
      )}
      <div className={`pt-help ${err ? 'is-error' : ''}`}>{err}</div>
      {draft.portfolio.length > 0 && (
        <ul className="tr-gallery">
          {draft.portfolio.map((p, i) => (
            <li key={p.id}>
              <div className="tr-gallery-img">
                <img src={p.src} alt={p.caption || `Portfolio photo ${i + 1}`} width="240" height="180" />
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
  const { t } = useTranslation();
  const company = isCompany(trader);
  const [co, setCo] = useState({ ...emptyCompany(), ...(trader.company || {}) });
  const [errors, setErrors] = useState({});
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
      title="Business details"
      description="Legal details printed on your VAT invoices. Customers see your trading name."
      actions={<Badge tone="info">{ACCOUNT_TYPES[trader.accountType] || ACCOUNT_TYPES.sole_trader}</Badge>}
      footer={company && <button type="button" className="lw-btn lw-btn-primary" onClick={submit}>{t('action.save')}</button>}
    >
      {company ? (
        <div className="pt-form">
          <CompanyFields value={co} onChange={setCo} errors={errors} prefix="bd" />
        </div>
      ) : (
        <>
          <dl className="pt-dl">
            <dt>Account type</dt>
            <dd>{ACCOUNT_TYPES.sole_trader}</dd>
            <dt>Trading name</dt>
            <dd>{trader.name}</dd>
          </dl>
          <p className="pt-panel-note-top pt-muted">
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
  const extra = trader.documents.filter((d) => !requiredTypes(trader).includes(d.type));
  return (
    <Panel
      title={t('trader.tab.credentials')}
      description="Checked by our verification team. Approved documents earn the Verified badge."
      actions={<Badge tone={KYC_TONE[trader.kyc] || 'neutral'}>{t(`trader.kyc.${trader.kyc}`, trader.kyc)}</Badge>}
      footer={
        <button
          type="button"
          className="lw-btn lw-btn-primary"
          onClick={() => {
            const res = updateStorefront({ cert: cert.trim(), insurance: insurance.trim() });
            if (res.ok) showToast('Credentials saved');
          }}
        >
          {t('action.save')}
        </button>
      }
    >
      <div className="pt-form">
        <div className="pt-form-row">
          <Field label={t('trader.cert')} htmlFor="cr-cert">
            {(a) => <input {...a} className="lw-input" value={cert} onChange={(e) => setCert(e.target.value)} />}
          </Field>
          <Field label={t('trader.insurance')} htmlFor="cr-ins">
            {(a) => <input {...a} className="lw-input" value={insurance} onChange={(e) => setInsurance(e.target.value)} />}
          </Field>
        </div>
        <div className="pt-field">
          <span className="pt-label">Required for a {isCompany(trader) ? 'limited company' : 'sole trader'}</span>
          {missing.length > 0 && (
            <p className="pt-help is-error" style={{ margin: 0 }}>
              Still needed: {missing.join(', ')}.
            </p>
          )}
          <RequiredDocsChecklist trader={trader} onUpload={(doc) => uploadDocument(doc)} />
        </div>
        {extra.length > 0 && (
          <div className="pt-field">
            <span className="pt-label">Other documents</span>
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
          </div>
        )}
      </div>
    </Panel>
  );
}

const requiredTypes = (trader) => REQUIRED_DOCS[trader.accountType] || REQUIRED_DOCS.sole_trader;
