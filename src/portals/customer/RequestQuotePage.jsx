import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CameraIcon, CheckIcon, SearchIcon, SendIcon, StarFilledIcon, XIcon } from '../../components/Icons';
import { ARRIVAL_WINDOWS, URGENCY_OPTIONS } from '../../constants/defaultState';
import { useMarketplace } from '../../hooks/useMarketplace';
import { liveCategories } from '../../services/categoryService';
import { CategoryOptions } from '../trader/common';
import { Badge, EmptyState, Field, Panel, Spinner } from '../../portal/ui';
import { useStickyColumns } from '../../portal/useStickyColumns';
import { computeAIScore, matchReasons } from '../../services/aiMatchService';
import { AccountTypeBadge } from '../../portal/badges';
import { UK_POSTCODE } from '../../utils/validators';
import { normalisePostcode, readDraft, writeDraft } from './customerData';

const MAX_PHOTOS = 4;
const STEPS = ['job', 'trader', 'review'];

// Downscale an image file to a JPEG data URL no wider/taller than 480px
const downscale = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, 480 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

const normaliseUrgency = (u) => {
  if (!u) return URGENCY_OPTIONS[2];
  if (URGENCY_OPTIONS.includes(u)) return u;
  const l = u.toLowerCase();
  return URGENCY_OPTIONS.find((o) => o.toLowerCase().slice(0, 6) === l.slice(0, 6)) || URGENCY_OPTIONS[2];
};

export default function RequestQuotePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { rawState, currentUser, listedTraders, createJobRequest } = useMarketplace();
  const categories = useMemo(() => liveCategories(rawState), [rawState]);
  const addresses = currentUser.addresses || [];
  const paramTrader = params.get('trader');

  const [d, setD] = useState(() => {
    const saved = readDraft() || {};
    const tr = rawState.traders.find((x) => x.id === (paramTrader || saved.traderId));
    const catFromName = categories.find((c) => c.name === saved.category);
    const defAddr = addresses.find((a) => a.isDefault) || addresses[0];
    const manualPostcode = saved.postcode && UK_POSTCODE.test(saved.postcode) ? saved.postcode : '';
    return {
      step: 0,
      categoryId: saved.categoryId || catFromName?.id || tr?.categoryIds?.[0] || categories[0]?.id || '',
      subService: saved.subService || '',
      title: saved.title || '',
      description: saved.description || '',
      urgency: normaliseUrgency(saved.urgency),
      preferredWindow: ARRIVAL_WINDOWS.includes(saved.preferredWindow) ? saved.preferredWindow : ARRIVAL_WINDOWS[1],
      photos: Array.isArray(saved.photos) ? saved.photos.slice(0, MAX_PHOTOS) : [],
      addressId: manualPostcode ? 'new' : saved.addressId || defAddr?.id || 'new',
      line: saved.line || '',
      postcode: manualPostcode || saved.newPostcode || '',
      traderId: paramTrader || saved.traderId || '',
      wider: false,
    };
  });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const headingRef = useRef(null);
  const layoutRef = useRef(null);
  useStickyColumns(layoutRef, d.step);
  const set = (patch) => setD((p) => ({ ...p, ...patch }));

  // Survive a login redirect or a refresh
  useEffect(() => {
    writeDraft({ ...d, newPostcode: d.postcode });
  }, [d]);

  useEffect(() => {
    headingRef.current?.focus();
  }, [d.step]);

  const category = categories.find((c) => c.id === d.categoryId);
  const address = d.addressId === 'new' ? { line: d.line, postcode: d.postcode } : addresses.find((a) => a.id === d.addressId) || { line: '', postcode: '' };

  const ranked = useMemo(() => {
    if (!category) return [];
    const weights = rawState.settings?.aiWeights;
    return listedTraders
      .filter((tr) => (tr.categoryIds || []).includes(category.id) || tr.category === category.name || tr.id === paramTrader)
      .map((tr) => ({ tr, ai: computeAIScore(tr, rawState.radius, category.name, weights) }))
      .sort((a, b) => b.ai.pct - a.ai.pct);
  }, [category, listedTraders, rawState.radius, rawState.settings?.aiWeights, paramTrader]);
  const inRadius = ranked.filter((r) => r.tr.distance <= rawState.radius || r.tr.id === paramTrader);
  const shown = d.wider || inRadius.length === 0 ? ranked : inRadius;
  const trader = rawState.traders.find((x) => x.id === d.traderId);

  const addPhotos = async (files) => {
    const room = MAX_PHOTOS - d.photos.length;
    const list = Array.from(files || []).filter((f) => f.type.startsWith('image/')).slice(0, room);
    if (!list.length) return;
    try {
      const urls = await Promise.all(list.map(downscale));
      setD((p) => ({ ...p, photos: [...p.photos, ...urls].slice(0, MAX_PHOTOS) }));
      setErrors((e) => ({ ...e, photos: '' }));
    } catch {
      setErrors((e) => ({ ...e, photos: 'One of those files could not be read as an image. Try a JPEG or PNG.' }));
    }
  };

  const validateJob = () => {
    const e = {};
    if (!category) e.categoryId = 'Choose the trade you need.';
    if (d.description.trim().length < 10) e.description = 'Describe the job in at least 10 characters so the trader can price it.';
    if (d.addressId === 'new') {
      if (!d.line.trim()) e.line = 'Enter the street address for the job.';
      if (!UK_POSTCODE.test(d.postcode.trim())) e.postcode = 'Enter a full UK postcode, like NW1 7HU.';
    }
    return e;
  };

  const go = (step) => {
    if (step > 0 && d.step === 0) {
      const e = validateJob();
      setErrors(e);
      const first = Object.keys(e)[0];
      if (first) {
        document.getElementById(`rq-${first}`)?.focus();
        return;
      }
    }
    if (step > 1 && !d.traderId) {
      setErrors({ traderId: 'Choose a trader to send your request to.' });
      return;
    }
    setErrors({});
    set({ step });
    window.scrollTo({ top: 0 });
  };

  const send = () => {
    setSending(true);
    const res = createJobRequest.silent({
      traderId: d.traderId,
      category: category?.name,
      subService: d.subService,
      title: d.title.trim(),
      description: d.description.trim(),
      urgency: d.urgency,
      preferredWindow: d.preferredWindow,
      photos: d.photos,
      postcode: normalisePostcode(address.postcode),
      address: address.line,
      shareAsLead: d.shareAsLead !== false,
    });
    setSending(false);
    if (!res.ok) {
      setErrors({ form: res.error });
      return;
    }
    writeDraft(null);
    navigate(`/customer/jobs/${res.result.id}`, { replace: true });
  };

  const stepLabels = [t('customer.step.job'), t('customer.step.trader'), t('customer.step.review')];
  const summaryJob = d.title.trim() || (d.description.trim() ? `${d.description.trim().slice(0, 70)}${d.description.trim().length > 70 ? '…' : ''}` : '');
  const summaryAddr = address.line || address.postcode ? [address.line, address.postcode && normalisePostcode(address.postcode)].filter(Boolean).join(', ') : '';

  return (
    <>
      <header className="cu-head cu-rq-head">
        <div style={{ minWidth: 0 }}>
          <h1>{t('customer.requestQuote')}</h1>
          <p>Free, with no obligation. You get a fixed written price in the chat before anything is booked.</p>
        </div>
        <ol className="pt-steps cu-rq-steps" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === d.step ? 'step' : undefined} className={i < d.step ? 'is-done' : ''}>
              {stepLabels[i]}
            </li>
          ))}
        </ol>
      </header>

      <h2 ref={headingRef} tabIndex={-1} className="visually-hidden">
        Step {d.step + 1} of 3: {stepLabels[d.step]}
      </h2>

      <div className="cu-rq" ref={layoutRef}>
      <div className="cu-rq-main">
      {d.step === 0 && (
        <Panel title={t('customer.step.job')} description="The more detail you give, the more accurate the fixed price.">
          <div className="pt-form cu-rq-form">
            <div className="pt-form-row">
              <Field label={t('customer.category')} error={errors.categoryId} htmlFor="rq-categoryId">
                {(a) => (
                  <select {...a} className="lw-select" value={d.categoryId} onChange={(e) => set({ categoryId: e.target.value, subService: '' })}>
                    <CategoryOptions categories={categories} />
                  </select>
                )}
              </Field>
              <Field label={t('customer.titleLabel')} optional htmlFor="rq-title">
                {(a) => <input {...a} className="lw-input" value={d.title} maxLength={80} placeholder="Leaking kitchen tap" onChange={(e) => set({ title: e.target.value })} />}
              </Field>
            </div>
            {category?.subServices?.length > 0 && (
              <fieldset className="pt-fieldset">
                <legend className="pt-label">
                  Type of work <span className="pt-label-opt">(optional)</span>
                </legend>
                <div className="pt-row">
                  {category.subServices.map((s) => (
                    <button key={s} type="button" className={`lw-pill-ctrl ${d.subService === s ? 'is-active' : ''}`} aria-pressed={d.subService === s} onClick={() => set({ subService: d.subService === s ? '' : s })}>
                      {s}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            <Field label={t('customer.description')} error={errors.description} htmlFor="rq-description" help="Contact details are removed automatically until a booking is locked.">
              {(a) => (
                <textarea
                  {...a}
                  className="lw-textarea"
                  rows={4}
                  value={d.description}
                  placeholder="What is wrong, where it is, and when it started. For example: the mixer tap drips constantly and there is a small leak under the sink. Access is through the back door."
                  onChange={(e) => set({ description: e.target.value })}
                  aria-required="true"
                />
              )}
            </Field>

            <div className="cu-rq-when">
              <fieldset className="pt-fieldset">
                <legend className="pt-label">{t('customer.urgency')}</legend>
                <div className="pt-choices pt-choices--compact cu-rq-urgency">
                  {URGENCY_OPTIONS.map((u) => (
                    <label key={u} className="pt-choice">
                      <input type="radio" name="rq-urgency" checked={d.urgency === u} onChange={() => set({ urgency: u })} />
                      <span className="pt-choice-body"><strong>{u.replace('–', ' to ')}</strong></span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <Field label={t('customer.window')} htmlFor="rq-window">
                {(a) => (
                  <select {...a} className="lw-select" value={d.preferredWindow} onChange={(e) => set({ preferredWindow: e.target.value })}>
                    {ARRIVAL_WINDOWS.map((w) => (
                      <option key={w} value={w}>{w.replace(' – ', ' to ')}</option>
                    ))}
                  </select>
                )}
              </Field>
            </div>

            <fieldset className="pt-fieldset">
              <legend className="pt-label">{t('customer.address')}</legend>
              <div className="pt-choices pt-choices--compact cu-rq-addr">
                {addresses.map((a) => (
                  <label key={a.id} className="pt-choice">
                    <input type="radio" name="rq-addr" checked={d.addressId === a.id} onChange={() => set({ addressId: a.id })} />
                    <span className="pt-choice-body">
                      <strong>{a.label}</strong>
                      <span>{a.line}, {a.postcode}</span>
                    </span>
                  </label>
                ))}
                <label className="pt-choice">
                  <input type="radio" name="rq-addr" checked={d.addressId === 'new'} onChange={() => set({ addressId: 'new' })} />
                  <span className="pt-choice-body">
                    <strong>A different address</strong>
                    <span>Enter it below</span>
                  </span>
                </label>
              </div>
            </fieldset>
            {d.addressId === 'new' && (
              <div className="pt-form-row cu-rq-newaddr">
                <Field label="Street address" error={errors.line} htmlFor="rq-line">
                  {(a) => <input {...a} className="lw-input" autoComplete="street-address" placeholder="Flat 4, 22 Arlington Road, Camden" value={d.line} onChange={(e) => set({ line: e.target.value })} />}
                </Field>
                <Field label="Postcode" error={errors.postcode} htmlFor="rq-postcode">
                  {(a) => <input {...a} className="lw-input" autoComplete="postal-code" placeholder="NW1 7HU" value={d.postcode} onChange={(e) => set({ postcode: e.target.value })} />}
                </Field>
              </div>
            )}

            <div className="pt-field">
              <span className="pt-label">
                {t('customer.photos')} <span className="pt-label-opt">(optional, up to {MAX_PHOTOS})</span>
              </span>
              {d.photos.length < MAX_PHOTOS && (
                <label
                  className="pt-drop cu-rq-drop"
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.currentTarget.classList.add('is-over');
                  }}
                  onDragLeave={(e) => e.currentTarget.classList.remove('is-over')}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.currentTarget.classList.remove('is-over');
                    addPhotos(e.dataTransfer.files);
                  }}
                >
                  <CameraIcon size={20} />
                  <span>
                    <strong>Add photos of the problem</strong>
                    <span className="pt-small"> Drop images here or choose files.</span>
                  </span>
                  <input type="file" accept="image/*" multiple className="visually-hidden" onChange={(e) => { addPhotos(e.target.files); e.target.value = ''; }} />
                </label>
              )}
              {d.photos.length > 0 && (
                <div className="pt-thumbs">
                  {d.photos.map((src, i) => (
                    <div className="pt-thumb" key={i}>
                      <img src={src} alt={`Photo ${i + 1}`} width="88" height="88" />
                      <button type="button" className="pt-iconbtn" aria-label={`Remove photo ${i + 1}`} onClick={() => set({ photos: d.photos.filter((_, x) => x !== i) })}>
                        <XIcon size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {errors.photos && <div className="pt-help is-error" role="alert">{errors.photos}</div>}
            </div>
          </div>
        </Panel>
      )}

      {d.step === 1 && (
        <Panel
          title={t('customer.step.trader')}
          description={`${category?.name}, ranked by rating, review sentiment, reply speed, completion rate and distance from ${rawState.city}.`}
          flush
        >
          {shown.length === 0 ? (
            <EmptyState
              icon={SearchIcon}
              title={`No ${category?.name} traders are taking work near ${rawState.city}`}
              text="Try another trade, or widen your search area in the directory."
              action={<Link to="/search" className="lw-btn lw-btn-outline">{t('customer.findTrader')}</Link>}
            />
          ) : (
            <fieldset className="cu-traders pt-fieldset">
              <legend className="visually-hidden">{t('customer.step.trader')}</legend>
              {shown.map(({ tr, ai }, i) => (
                <label key={tr.id} className="pt-choice cu-trader">
                  <input type="radio" name="rq-trader" checked={d.traderId === tr.id} onChange={() => set({ traderId: tr.id })} />
                  <span className="pt-choice-body">
                    <span className="cu-trader-top">
                      <strong>{tr.name}</strong>
                      {i === 0 && <Badge tone="sch">{t('customer.topMatch')}</Badge>}
                      {tr.verified && <Badge tone="ok">Verified</Badge>}
                      <AccountTypeBadge trader={tr} />
                      <span className="pt-spacer" />
                      <span className="pt-num cu-trader-score">{ai.pct}% match</span>
                    </span>
                    <span className="cu-trader-meta">
                      <span className="cu-rating">
                        <StarFilledIcon size={12} /> {Number(tr.rating).toFixed(2)} ({tr.reviews} reviews)
                      </span>
                      <span>{tr.distance} miles away</span>
                      <span>Replies in about {tr.avgReplyMins} min</span>
                      <span>Call-out {tr.callout}</span>
                    </span>
                    <span>{matchReasons(tr, ai).join(', ')}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          )}
          {!d.wider && inRadius.length > 0 && ranked.length > inRadius.length && (
            <div className="pt-panel-foot" style={{ justifyContent: 'flex-start' }}>
              <button type="button" className="lw-btn pt-btn-ghost lw-btn-sm" onClick={() => set({ wider: true })}>
                Show {ranked.length - inRadius.length} more beyond {rawState.radius} miles
              </button>
            </div>
          )}
          {errors.traderId && <p className="pt-help is-error" role="alert" style={{ padding: '0 var(--space-lg)' }}>{errors.traderId}</p>}
        </Panel>
      )}

      {d.step === 2 && (
        <Panel title={t('customer.step.review')} description={`${trader?.name} gets your request and replies in the chat with a fixed quote.`}>
          <dl className="pt-dl">
            <dt>Trader</dt>
            <dd>
              <span className="pt-row">
                {trader?.name} <AccountTypeBadge trader={trader} />
              </span>
            </dd>
            <dt>Trade</dt>
            <dd>{category?.name}{d.subService ? `, ${d.subService}` : ''}</dd>
            {d.title && (
              <>
                <dt>Title</dt>
                <dd>{d.title}</dd>
              </>
            )}
            <dt>Details</dt>
            <dd style={{ whiteSpace: 'pre-wrap' }}>{d.description}</dd>
            <dt>Urgency</dt>
            <dd>{d.urgency.replace('–', ' to ')}</dd>
            <dt>Preferred arrival</dt>
            <dd>{d.preferredWindow.replace(' – ', ' to ')}</dd>
            <dt>Address</dt>
            <dd>{address.line}, {normalisePostcode(address.postcode)}</dd>
            <dt>Photos</dt>
            <dd>{d.photos.length ? `${d.photos.length} attached` : 'None'}</dd>
          </dl>
          {errors.form && (
            <div className="pt-banner pt-banner--danger" role="alert" style={{ marginTop: 'var(--space-md)', marginBottom: 0 }}>
              <div className="pt-banner-body">
                <strong>{errors.form}</strong>
                <p>Edit the description and try again. Phone numbers, emails and links are not allowed before booking.</p>
              </div>
            </div>
          )}
          <label className="pt-choice" style={{ marginTop: 'var(--space-md)', alignItems: 'flex-start' }}>
            <input type="checkbox" checked={d.shareAsLead !== false} onChange={(e) => set({ shareAsLead: e.target.checked })} />
            <span>
              <strong>Also get quotes from up to 4 more verified traders</strong>
              <span className="pt-small pt-muted" style={{ display: 'block' }}>
                Your job and area go on the Local Workman leads board. Only traders who unlock it see your name and address.
              </span>
            </span>
          </label>
          <p className="pt-panel-foot-note pt-muted pt-small">
            <CheckIcon size={14} />{' '}
            {d.shareAsLead !== false
              ? `Your address goes to ${trader?.name || 'your trader'} and at most 4 traders who unlock your request.`
              : 'Your address is only shared with the trader you choose.'}
          </p>
        </Panel>
      )}

      </div>

      {/* Live summary of the request, with the step buttons always in reach */}
      <aside className="cu-rail cu-rq-side" aria-labelledby="rq-sum-h">
        <section>
          <h2 id="rq-sum-h">Your request</h2>
          <dl className="cu-rail-dl cu-rq-dl">
            <dt>Trade</dt>
            <dd>{category?.name || 'Not chosen'}{d.subService ? `, ${d.subService}` : ''}</dd>
            <dt>Job</dt>
            <dd className={summaryJob ? '' : 'pt-muted'}>{summaryJob || 'Not described yet'}</dd>
            <dt>Urgency</dt>
            <dd>{d.urgency.replace('–', ' to ')}</dd>
            <dt>Arrival</dt>
            <dd>{d.preferredWindow.replace(' – ', ' to ')}</dd>
            <dt>Address</dt>
            <dd className={summaryAddr ? '' : 'pt-muted'}>{summaryAddr || 'Not set'}</dd>
            <dt>Photos</dt>
            <dd>{d.photos.length ? `${d.photos.length} attached` : 'None'}</dd>
            <dt>Trader</dt>
            <dd className={trader ? 'pt-strong' : 'pt-muted'}>{trader?.name || 'Chosen in step 2'}</dd>
          </dl>
        </section>
        <section className="cu-rq-actions">
          {d.step < 2 ? (
            <button type="button" className="lw-btn lw-btn-primary" onClick={() => go(d.step + 1)} disabled={d.step === 1 && shown.length === 0}>
              {d.step === 0 ? `${t('customer.next')}: ${stepLabels[1].toLowerCase()}` : `${t('customer.next')}: ${stepLabels[2].toLowerCase()}`}
            </button>
          ) : (
            <button type="button" className="lw-btn lw-btn-primary" onClick={send} aria-busy={sending || undefined} disabled={sending}>
              {sending ? <Spinner /> : <SendIcon size={16} />} {t('customer.sendRequest')}
            </button>
          )}
          {d.step > 0 ? (
            <button type="button" className="lw-btn lw-btn-outline" onClick={() => go(d.step - 1)}>
              {t('action.back')}
            </button>
          ) : (
            <Link to="/customer" className="lw-btn pt-btn-ghost">{t('action.cancel')}</Link>
          )}
          <p className="cu-rail-note">
            <CheckIcon size={14} /> Nothing is booked until you accept a fixed quote. You pay after the work is done.
          </p>
        </section>
      </aside>
      </div>
    </>
  );
}
