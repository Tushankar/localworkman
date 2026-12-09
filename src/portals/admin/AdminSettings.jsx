import { formatGBP } from '../../utils/formatters';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useMarketplace } from '../../hooks/useMarketplace';
import { activeRecommendationPolicy } from '../../services/aiMatchService';
import { useStickyColumns } from '../../portal/useStickyColumns';
import { Badge, Banner, Field, MoneyInput, PageHead, Panel, Switch } from '../../portal/ui';
import { timeAgo } from '../../utils/time';
import '../../styles/v2-governance.css';

const RULES = [
  ['abuse', 'Block abuse, profanity and harassment', 'In all supported languages.'],
  ['contactLeak', 'Block phone numbers and emails', 'Including spelled-out digits such as "zero seven".'],
  ['offPlatform', 'Block links and off-platform payment requests', 'WhatsApp, bank transfer, cash in hand and URLs.'],
  ['allowContactAfterBooking', 'Allow contact details once a booking is locked', 'So the trader can coordinate access on the day.'],
];

const CHANNELS = [
  ['Dashboard', 'Socket.io real-time notifications'],
  ['WhatsApp Business', 'Twilio or Meta Cloud API'],
  ['Email', 'SendGrid or AWS SES'],
  ['SMS', 'Twilio'],
];

const DEFAULT_PLANS = { individual: 50, company: 120 };

export default function AdminSettings() {
  const { t } = useTranslation();
  const { rawState: s, adminUpdate, showToast, can } = useMarketplace();
  const canWrite = can('settings', 'write');
  const [d, setD] = useState(() => structuredClone(s.settings));
  const [errors, setErrors] = useState({});
  const gridRef = useRef(null);
  useStickyColumns(gridRef);

  useEffect(() => {
    setD(structuredClone(s.settings));
  }, [s.settings]);

  const dirty = JSON.stringify(d) !== JSON.stringify(s.settings);
  const set = (k, v) => setD((p) => ({ ...p, [k]: v }));
  const setM = (k, v) => setD((p) => ({ ...p, moderation: { ...p.moderation, [k]: v } }));
  // Tier 1 (individual) also drives the legacy subscriptionPrice read by older screens
  const plans = { individual: d.plans?.individual ?? d.subscriptionPrice ?? DEFAULT_PLANS.individual, company: d.plans?.company ?? DEFAULT_PLANS.company };
  const setPlan = (k, v) => setD((p) => ({ ...p, plans: { ...plans, [k]: v }, ...(k === 'individual' ? { subscriptionPrice: v } : {}) }));
  const policy = activeRecommendationPolicy(s);

  const save = () => {
    const e = {};
    if (!d.platformName.trim()) e.platformName = 'Enter the platform name.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.supportEmail)) e.supportEmail = 'Enter a valid support email.';
    if (!(Number(plans.individual) > 0)) e.planIndividual = 'Price must be more than £0.';
    if (!(Number(plans.company) > 0)) e.planCompany = 'Price must be more than £0.';
    else if (Number(plans.company) < Number(plans.individual)) e.planCompany = 'The Company plan cannot cost less than the Individual plan.';
    if (!(Number(d.annualDiscountPct ?? 16) >= 0 && Number(d.annualDiscountPct ?? 16) <= 50)) e.annualDiscountPct = 'Use 0 to 50 percent.';
    if (!(Number(d.graceDays) >= 0 && Number(d.graceDays) <= 30)) e.graceDays = 'Use 0 to 30 days.';
    if (!(Number(d.vatRate) >= 0 && Number(d.vatRate) <= 30)) e.vatRate = 'Use 0 to 30 percent.';
    if (!(Number(d.moderation.priceAnomalyPct) >= 5)) e.priceAnomalyPct = 'Use 5 percent or more.';
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) {
      document.getElementById(`set-${first}`)?.focus();
      return;
    }
    const individual = Number(plans.individual);
    const res = adminUpdate(
      {
        settings: {
          ...d,
          plans: { ...(d.plans || {}), individual, company: Number(plans.company) },
          subscriptionPrice: individual,
          annualDiscountPct: Number(d.annualDiscountPct ?? 16),
          graceDays: Number(d.graceDays),
          vatRate: Number(d.vatRate),
          moderation: { ...d.moderation, priceAnomalyPct: Number(d.moderation.priceAnomalyPct) },
        },
      },
      'Updated platform settings',
      'Settings'
    );
    if (res?.ok) showToast('Settings saved and live');
  };

  const num = (k, label, help, props = {}) => (
    <Field label={label} error={errors[k]} help={help} htmlFor={`set-${k}`}>
      {(a) => <input {...a} id={`set-${k}`} className="lw-input" type="number" inputMode="numeric" value={d[k]} disabled={!canWrite} onChange={(e) => set(k, e.target.value)} {...props} />}
    </Field>
  );

  return (
    <>
      <PageHead
        title={t('admin.settings')}
        description="Plans, pricing, notification channels and safety rules for the whole marketplace."
        actions={
          <>
            {dirty && (
              <button type="button" className="lw-btn lw-btn-outline" onClick={() => setD(structuredClone(s.settings))}>
                Discard
              </button>
            )}
            <button type="button" className="lw-btn lw-btn-primary" disabled={!dirty || !canWrite} onClick={save}>
              {t('action.save')}
            </button>
          </>
        }
      />

      {!canWrite && (
        <div className="gv-readonly">
          <Banner tone="info" title="Read-only">
            Your role can view platform settings. Changing them needs write access to Platform settings.
          </Banner>
        </div>
      )}
      {d.maintenanceMode && <Banner tone="warn" title="Maintenance mode is on">Customers and traders see a maintenance notice once you save.</Banner>}

      <div className="pt-grid pt-grid--2" style={{ alignItems: 'start' }} ref={gridRef}>
        <div className="pt-stack">
          <Panel title="Platform">
            <div className="pt-form">
              <Field label="Platform name" error={errors.platformName} htmlFor="set-platformName">
                {(a) => <input {...a} id="set-platformName" className="lw-input" value={d.platformName} disabled={!canWrite} onChange={(e) => set('platformName', e.target.value)} />}
              </Field>
              <Field label="Support email" error={errors.supportEmail} htmlFor="set-supportEmail">
                {(a) => <input {...a} id="set-supportEmail" className="lw-input" type="email" value={d.supportEmail} disabled={!canWrite} onChange={(e) => set('supportEmail', e.target.value)} />}
              </Field>
              <div className="pt-form-row">
                {num('graceDays', 'Grace period', 'Days before a past-due profile is hidden', { min: 0, max: 30 })}
                {num('vatRate', 'VAT rate', 'Percent, on invoices', { min: 0, max: 30 })}
              </div>
              <Switch checked={d.maintenanceMode} disabled={!canWrite} onChange={(v) => set('maintenanceMode', v)} label="Maintenance mode" />
            </div>
          </Panel>

          <Panel title="Plans" description="Monthly Stripe subscription per provider account, inc. VAT. Upgrades from Individual to Company are prorated on the difference.">
            <div className="pt-form-row">
              <Field label="Tier 1: Individual" error={errors.planIndividual} help="Sole traders and self-employed providers" htmlFor="set-planIndividual">
                {(a) => <MoneyInput {...a} id="set-planIndividual" value={plans.individual} disabled={!canWrite} onChange={(v) => setPlan('individual', v)} />}
              </Field>
              <Field label="Tier 2: Company" error={errors.planCompany} help="Limited companies with teams and rosters" htmlFor="set-planCompany">
                {(a) => <MoneyInput {...a} id="set-planCompany" value={plans.company} disabled={!canWrite} onChange={(v) => setPlan('company', v)} />}
              </Field>
            </div>
            <div className="pt-form-row">
              <Field
                label="Annual billing discount"
                error={errors.annualDiscountPct}
                help={`Percent off 12 months. Annual: Individual ${formatGBP(Math.round(Number(plans.individual) * 12 * (1 - Number(d.annualDiscountPct ?? 16) / 100) * 100) / 100)}, Company ${formatGBP(Math.round(Number(plans.company) * 12 * (1 - Number(d.annualDiscountPct ?? 16) / 100) * 100) / 100)} a year`}
                htmlFor="set-annualDiscountPct"
              >
                {(a) => <input {...a} id="set-annualDiscountPct" className="lw-input" type="number" inputMode="numeric" min="0" max="50" value={d.annualDiscountPct ?? 16} disabled={!canWrite} onChange={(e) => set('annualDiscountPct', e.target.value)} />}
              </Field>
            </div>
          </Panel>

          <Panel title="Notification channels" description="Each user picks their channels per category in their notification settings.">
            <ul className="gv-channels">
              {CHANNELS.map(([name, provider]) => (
                <li key={name}>
                  <strong>{name}</strong>
                  <Badge tone="off">Simulated</Badge>
                  <span className="pt-muted pt-small">{provider}: simulated in this demo; connect provider keys in production.</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="pt-stack">
          <Panel title="AI moderation rules" description="Applied to chat, job requests, profiles, quote notes and reviews before anything is stored or delivered.">
            <div className="pt-form">
              {RULES.map(([k, label, help]) => (
                <div key={k} className="ad-setting">
                  <Switch checked={d.moderation[k]} disabled={!canWrite} onChange={(v) => setM(k, v)} label={label} />
                  <span className="pt-muted pt-small">{help}</span>
                </div>
              ))}
              <Field label="Flag a revised quote that rises by more than" error={errors.priceAnomalyPct} help="Sent to the moderation queue as a price anomaly." htmlFor="set-priceAnomalyPct">
                {(a) => (
                  <div className="pt-row" style={{ flexWrap: 'nowrap' }}>
                    <input {...a} id="set-priceAnomalyPct" className="lw-input" style={{ maxWidth: 120 }} type="number" min="5" inputMode="numeric" value={d.moderation.priceAnomalyPct} disabled={!canWrite} onChange={(e) => setM('priceAnomalyPct', e.target.value)} />
                    <span>percent</span>
                  </div>
                )}
              </Field>
            </div>
          </Panel>

          <Panel
            title="AI ranking and guidelines"
            description="Ranking weights, natural-language rules, the moderation guideline document and promoted placement are versioned in AI rules."
            footer={
              <Link to="/admin/ai-rules" className="lw-btn lw-btn-outline lw-btn-sm">
                Open AI rules
              </Link>
            }
          >
            <p className="pt-muted pt-small" style={{ margin: 0 }}>
              {policy ? `Recommendation logic v${policy.version} is live, published by ${policy.updatedBy} ${timeAgo(policy.updatedAt)}.` : 'No recommendation logic published yet: the default weights apply.'}
            </p>
          </Panel>
        </div>
      </div>
    </>
  );
}
