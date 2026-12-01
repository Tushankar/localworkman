import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMarketplace } from '../../hooks/useMarketplace';
import { computeAIScore } from '../../services/aiMatchService';
import { isTraderListed } from '../../services/marketplaceService';
import { Banner, Field, MoneyInput, PageHead, Panel, Switch } from '../../portal/ui';

const WEIGHTS = [
  ['w1', 'Bayesian star rating', 'Average rating, pulled towards the platform mean until a trader has enough reviews.'],
  ['w2', 'Review sentiment', 'What written reviews say, scored by the language model.'],
  ['w3', 'Response speed', 'How fast the trader usually replies to a new request.'],
  ['w4', 'Job completion ratio', 'Share of booked jobs completed and paid.'],
  ['w5', 'Proximity', 'Distance from the customer, relative to the search radius.'],
];

const RULES = [
  ['abuse', 'Block abuse, profanity and harassment', 'In all supported languages.'],
  ['contactLeak', 'Block phone numbers and emails', 'Including spelled-out digits such as "zero seven".'],
  ['offPlatform', 'Block links and off-platform payment requests', 'WhatsApp, bank transfer, cash in hand and URLs.'],
  ['allowContactAfterBooking', 'Allow contact details once a booking is locked', 'So the trader can coordinate access on the day.'],
];

export default function AdminSettings() {
  const { t } = useTranslation();
  const { rawState: s, adminUpdate, showToast } = useMarketplace();
  const [d, setD] = useState(() => structuredClone(s.settings));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setD(structuredClone(s.settings));
  }, [s.settings]);

  const dirty = JSON.stringify(d) !== JSON.stringify(s.settings);
  const wsum = WEIGHTS.reduce((a, [k]) => a + Number(d.aiWeights[k] || 0), 0) || 1;
  const set = (k, v) => setD((p) => ({ ...p, [k]: v }));
  const setW = (k, v) => setD((p) => ({ ...p, aiWeights: { ...p.aiWeights, [k]: Number(v) } }));
  const setM = (k, v) => setD((p) => ({ ...p, moderation: { ...p.moderation, [k]: v } }));

  const preview = useMemo(
    () =>
      s.traders
        .filter((tr) => isTraderListed(s, tr))
        .map((tr) => ({ tr, now: computeAIScore(tr, s.radius, '', s.settings.aiWeights).pct, next: computeAIScore(tr, s.radius, '', d.aiWeights).pct }))
        .sort((a, b) => b.next - a.next),
    [s, d.aiWeights]
  );
  const currentOrder = [...preview].sort((a, b) => b.now - a.now).map((x) => x.tr.id);

  const save = () => {
    const e = {};
    if (!d.platformName.trim()) e.platformName = 'Enter the platform name.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.supportEmail)) e.supportEmail = 'Enter a valid support email.';
    if (!(Number(d.subscriptionPrice) > 0)) e.subscriptionPrice = 'Price must be more than £0.';
    if (!(Number(d.graceDays) >= 0 && Number(d.graceDays) <= 30)) e.graceDays = 'Use 0 to 30 days.';
    if (!(Number(d.vatRate) >= 0 && Number(d.vatRate) <= 30)) e.vatRate = 'Use 0 to 30 percent.';
    if (!(Number(d.moderation.priceAnomalyPct) >= 5)) e.priceAnomalyPct = 'Use 5 percent or more.';
    if (wsum <= 0) e.weights = 'At least one weight must be above zero.';
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) {
      document.getElementById(`set-${first}`)?.focus();
      return;
    }
    adminUpdate(
      {
        settings: {
          ...d,
          subscriptionPrice: Number(d.subscriptionPrice),
          graceDays: Number(d.graceDays),
          vatRate: Number(d.vatRate),
          moderation: { ...d.moderation, priceAnomalyPct: Number(d.moderation.priceAnomalyPct) },
        },
      },
      'Updated platform settings',
      'Settings'
    );
    showToast('Settings saved and live');
  };

  const num = (k, label, help, props = {}) => (
    <Field label={label} error={errors[k]} help={help} htmlFor={`set-${k}`}>
      {(a) => <input {...a} id={`set-${k}`} className="lw-input" type="number" inputMode="numeric" value={d[k]} onChange={(e) => set(k, e.target.value)} {...props} />}
    </Field>
  );

  return (
    <>
      <PageHead
        title={t('admin.settings')}
        description="Pricing, ranking and safety rules for the whole marketplace."
        actions={
          <>
            {dirty && (
              <button type="button" className="lw-btn lw-btn-outline" onClick={() => setD(structuredClone(s.settings))}>
                Discard
              </button>
            )}
            <button type="button" className="lw-btn lw-btn-primary" disabled={!dirty} onClick={save}>
              {t('action.save')}
            </button>
          </>
        }
      />

      {d.maintenanceMode && <Banner tone="warn" title="Maintenance mode is on">Customers and traders see a maintenance notice once you save.</Banner>}

      <div className="pt-grid pt-grid--2" style={{ alignItems: 'start' }}>
        <div className="pt-stack">
          <Panel title="Platform">
            <div className="pt-form">
              <Field label="Platform name" error={errors.platformName} htmlFor="set-platformName">
                {(a) => <input {...a} id="set-platformName" className="lw-input" value={d.platformName} onChange={(e) => set('platformName', e.target.value)} />}
              </Field>
              <Field label="Support email" error={errors.supportEmail} htmlFor="set-supportEmail">
                {(a) => <input {...a} id="set-supportEmail" className="lw-input" type="email" value={d.supportEmail} onChange={(e) => set('supportEmail', e.target.value)} />}
              </Field>
              <div className="pt-form-row pt-form-row--3">
                <Field label="Trader subscription" error={errors.subscriptionPrice} help="Per month, inc. VAT" htmlFor="set-subscriptionPrice">
                  {(a) => <MoneyInput {...a} id="set-subscriptionPrice" value={d.subscriptionPrice} onChange={(v) => set('subscriptionPrice', v)} />}
                </Field>
                {num('graceDays', 'Grace period', 'Days before a past-due profile is hidden', { min: 0, max: 30 })}
                {num('vatRate', 'VAT rate', 'Percent, on invoices', { min: 0, max: 30 })}
              </div>
              <Switch checked={d.maintenanceMode} onChange={(v) => set('maintenanceMode', v)} label="Maintenance mode" />
            </div>
          </Panel>

          <Panel title="AI moderation rules" description="Applied to chat, job requests, profiles, quote notes and reviews before anything is stored or delivered.">
            <div className="pt-form">
              {RULES.map(([k, label, help]) => (
                <div key={k} className="ad-setting">
                  <Switch checked={d.moderation[k]} onChange={(v) => setM(k, v)} label={label} />
                  <span className="pt-muted pt-small">{help}</span>
                </div>
              ))}
              <Field label="Flag a revised quote that rises by more than" error={errors.priceAnomalyPct} help="Sent to the moderation queue as a price anomaly." htmlFor="set-priceAnomalyPct">
                {(a) => (
                  <div className="pt-row" style={{ flexWrap: 'nowrap' }}>
                    <input {...a} id="set-priceAnomalyPct" className="lw-input" style={{ maxWidth: 120 }} type="number" min="5" inputMode="numeric" value={d.moderation.priceAnomalyPct} onChange={(e) => setM('priceAnomalyPct', e.target.value)} />
                    <span>percent</span>
                  </div>
                )}
              </Field>
            </div>
          </Panel>
        </div>

        <Panel
          title="AI ranking weights"
          description="Each trader's match score is a weighted average of five signals. Weights are relative: what counts is each one's share of the total."
        >
          <div className="pt-form">
            {errors.weights && <p className="pt-help is-error" id="set-weights" tabIndex={-1}>{errors.weights}</p>}
            {WEIGHTS.map(([k, label, help]) => (
              <div key={k} className="ad-weight">
                <div className="pt-row" style={{ justifyContent: 'space-between' }}>
                  <label htmlFor={`w-${k}`} className="pt-label">
                    {label}
                  </label>
                  <span className="pt-num pt-strong">{Math.round((Number(d.aiWeights[k]) / wsum) * 100)}%</span>
                </div>
                <input id={`w-${k}`} className="ad-range" type="range" min="0" max="50" step="1" value={d.aiWeights[k]} onChange={(e) => setW(k, e.target.value)} aria-describedby={`w-${k}-help`} />
                <span id={`w-${k}-help`} className="pt-muted pt-small">
                  {help}
                </span>
              </div>
            ))}
          </div>
          <h3 className="ad-subhead">Ranking preview</h3>
          <p className="pt-muted pt-small" style={{ marginTop: 0 }}>
            Listed traders around {s.city} within {s.radius} miles, scored with the weights above.
          </p>
          <div className="pt-table-wrap">
            <table className="pt-table">
              <thead>
                <tr>
                  <th className="num">Rank</th>
                  <th>Trader</th>
                  <th className="num">Now</th>
                  <th className="num">With changes</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((p, i) => {
                  const was = currentOrder.indexOf(p.tr.id);
                  return (
                    <tr key={p.tr.id}>
                      <td className="num">
                        {i + 1}
                        {was !== i && <span className="pt-muted pt-small"> (was {was + 1})</span>}
                      </td>
                      <td>{p.tr.name}</td>
                      <td className="num pt-muted">{p.now}%</td>
                      <td className="num pt-strong">{p.next}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </>
  );
}
