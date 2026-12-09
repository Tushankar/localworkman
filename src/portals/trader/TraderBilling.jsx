import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CheckIcon, DownloadIcon, ReceiptIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { findPacket, upgradeQuote } from '../../services/enterpriseService';
import { annualDiscountPct, effectiveSubscription, graceDaysLeft, intervalOf, planCharge, planKeyOf, planPrice } from '../../services/marketplaceService';
import { downloadCSV, downloadTablePDF } from '../../utils/exporters';
import { formatGBP } from '../../utils/formatters';
import { fmtDate } from '../../utils/time';
import { COMPANY_NUMBER_RE, VAT_NUMBER_RE } from '../../utils/validators';
import { Badge, Banner, ConfirmDialog, Dialog, EmptyState, Field, PageHead, Panel, SkeletonRows, useLoad } from '../../portal/ui';
import { SubBadge } from '../../portal/badges';
import { formatCardNumber, formatExpiry } from './common';
import '../../styles/v2-discovery.css';

const INV_TONE = { paid: 'ok', failed: 'danger', void: 'neutral', open: 'info', refunded: 'neutral' };
const DAY = 86400000;
const PLAN_NAMES = { individual: 'Individual plan', company: 'Company plan' };

// What the Company tier adds on top of Individual (spec 2.2 / 4.2)
const COMPANY_ADDS = [
  'Multi-worker job dispatch',
  'Hire verified platform traders',
  'Onboard external staff, accounts created for them',
  'Internal work pricing per worker',
  'Private company community chat',
  'Corporate analytics',
  'HMRC VAT reporting',
];

export default function TraderBilling() {
  const { t } = useTranslation();
  const { myTrader, rawState, retryPayment, setCancelAtPeriodEnd, setBillingInterval, showToast } = useMarketplace();
  const [switchTo, setSwitchTo] = useState(null);
  const [switchError, setSwitchError] = useState('');
  const loading = useLoad('trader-billing');
  const [cardOpen, setCardOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  // 'start' = new upgrade (charge, then packet); 'fix' = resubmit flagged documents
  const [upgradeMode, setUpgradeMode] = useState(null);
  const [undo, setUndo] = useState(false);
  const undoTimer = useRef(null);
  useEffect(() => () => clearTimeout(undoTimer.current), []);

  const sub = myTrader.subscription || {};
  const status = effectiveSubscription(myTrader, rawState.settings);
  const days = graceDaysLeft(myTrader, rawState.settings);
  const planKey = planKeyOf(myTrader);
  const planName = PLAN_NAMES[planKey];
  const monthly = planPrice(rawState, myTrader);
  const yearly = intervalOf(myTrader) === 'year';
  // What one billing period costs: the monthly price, or the discounted annual charge
  const price = planCharge(rawState, myTrader);
  const discount = annualDiscountPct(rawState);
  const annualCharge = planCharge(rawState, myTrader, 'year');
  const unit = yearly ? '/year' : '/month';
  const invoices = sub.invoices || [];
  const unpaid = status === 'past_due' || status === 'paused';
  const ended = status === 'canceled' || status === 'incomplete';

  // Accounts a company created for an external worker: the company covers them
  const sponsored = !!myTrader.provisionedBy || status === 'sponsored';
  const sponsor = rawState.traders.find((x) => x.id === myTrader.provisionedBy);
  const sponsorName = sponsor?.name || 'your company';

  const upgrade = myTrader.upgrade || null;
  const packet = upgrade?.verificationId ? findPacket(rawState, upgrade.verificationId) : null;
  const upgradeOpen = ['pending_verification', 'ai_flagged', 'clarification'].includes(upgrade?.status);
  const canOfferUpgrade = !sponsored && planKey === 'individual' && !upgradeOpen;

  const receipt = (inv) =>
    downloadTablePDF({
      title: `Subscription receipt ${inv.id}`,
      subtitle: `${myTrader.name}, ${fmtDate(inv.date)}`,
      columns: [
        { key: 'item', label: 'Item' },
        { key: 'amount', label: 'Amount' },
      ],
      rows: [
        { item: inv.description || `Local Workman ${planName}, 1 ${yearly ? 'year' : 'month'}`, amount: formatGBP(inv.amount - inv.vat) },
        { item: 'VAT at 20%', amount: formatGBP(inv.vat) },
        { item: 'Total', amount: formatGBP(inv.amount) },
        { item: 'Status', amount: inv.status },
        { item: 'Card', amount: sub.card ? `${sub.card.brand} ending ${sub.card.last4}` : '' },
      ],
      filename: `${inv.id}.pdf`,
    });

  const cancelNow = () => {
    setCancelAtPeriodEnd(true);
    setCancelOpen(false);
    setUndo(true);
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(false), 8000);
  };

  // The last row of the subscription list changes with the state of the plan
  let renewLabel = 'Renews on';
  let renewValue = fmtDate(sub.renewsOn);
  if (sub.cancelAtPeriodEnd) renewLabel = 'Ends on';
  else if (status === 'past_due') {
    renewLabel = 'Payment due';
    renewValue = days != null ? `Now, retry by ${fmtDate(new Date(Date.now() + days * DAY).toISOString())}` : 'Now';
  } else if (status === 'paused') renewLabel = 'Was due';
  else if (status === 'canceled') renewLabel = 'Ended on';

  const statusBadge = sponsored ? (
    <Badge tone="info">Sponsored</Badge>
  ) : sub.cancelAtPeriodEnd && status === 'active' ? (
    <Badge tone="warn">Cancelling</Badge>
  ) : (
    <SubBadge status={status} />
  );

  const description = sponsored
    ? `Your account is sponsored by ${sponsorName}. There is no subscription to pay.`
    : `${planName} · ${formatGBP(price)}${unit}, billed ${yearly ? 'annually' : 'monthly'} by Stripe. No lead fees, no commission.`;

  return (
    <div className="tp tu-narrow">
      <PageHead title={t('nav.billing')} description={description} />
      {!sponsored && status === 'past_due' && (
        <Banner
          tone="warn"
          title={`Payment failed. ${days} day${days === 1 ? '' : 's'} of grace left.`}
          actions={
            <button type="button" className="lw-btn lw-btn-primary lw-btn-sm" onClick={() => retryPayment()}>
              {t('trader.retryPayment')}, {formatGBP(price)}
            </button>
          }
        >
          You stay visible in search until then. Update your card first if it has expired.
        </Banner>
      )}
      {!sponsored && status === 'paused' && (
        <Banner
          tone="danger"
          title="Your profile is paused and hidden from search."
          actions={
            <button type="button" className="lw-btn lw-btn-primary lw-btn-sm" onClick={() => retryPayment()}>
              Pay {formatGBP(price)} and go live
            </button>
          }
        >
          The grace period ended without a successful payment.
        </Banner>
      )}
      {undo && (
        <Banner
          tone="info"
          title={`Subscription set to end on ${fmtDate(sub.renewsOn)}.`}
          actions={
            <button
              type="button"
              className="lw-btn lw-btn-outline lw-btn-sm"
              onClick={() => {
                setCancelAtPeriodEnd(false);
                setUndo(false);
                showToast('Cancellation undone');
              }}
            >
              Undo
            </button>
          }
        />
      )}

      {!sponsored && upgrade && <UpgradeStatus upgrade={upgrade} packet={packet} planKey={planKey} onFix={() => setUpgradeMode('fix')} />}

      {sponsored ? (
        <Panel title="Sponsored account" actions={statusBadge}>
          <dl className="tu-dl is-light">
            <dt>Sponsored by</dt>
            <dd>{sponsor ? sponsor.name : 'Your company'}</dd>
            <dt>Subscription</dt>
            <dd>None to pay. {sponsorName} added you to their roster and covers your account.</dd>
            <dt>Your work</dt>
            <dd>
              Jobs they dispatch to you are in{' '}
              <Link className="tu-link" to="/trader/company-work">
                Company work
              </Link>
              .
            </dd>
          </dl>
        </Panel>
      ) : (
        <div className="tu-g2e">
          <Panel
            title="Subscription"
            actions={statusBadge}
            footer={
              !loading &&
              !ended && (
                <div className="tu-row" style={{ flex: 1, flexWrap: 'wrap', gap: 10 }}>
                  {sub.cancelAtPeriodEnd ? (
                    <>
                      <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setCancelAtPeriodEnd(false)}>
                        {t('trader.resume')}
                      </button>
                      {sub.renewsOn && <span className="tu-small tu-faint">Your listing stays live until {fmtDate(sub.renewsOn)}.</span>}
                    </>
                  ) : (
                    <>
                      <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setCancelOpen(true)}>
                        {t('trader.cancelAtEnd')}
                      </button>
                      {!unpaid && sub.renewsOn && <span className="tu-small tu-faint">You keep your listing until {fmtDate(sub.renewsOn)}.</span>}
                    </>
                  )}
                </div>
              )
            }
          >
            {loading ? (
              <SkeletonRows rows={2} />
            ) : (
              <dl className="tu-dl is-light">
                <dt>Plan</dt>
                <dd>
                  {planName}, {yearly ? 'annual' : 'monthly'}
                  {!ended && !unpaid && (
                    <>
                      {' '}
                      <button type="button" className="tu-link" style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }} onClick={() => { setSwitchError(''); setSwitchTo(yearly ? 'month' : 'year'); }}>
                        {yearly ? (sub.pendingInterval === 'month' ? 'Keep annual billing' : 'Switch to monthly') : `Switch to annual, save ${discount}%`}
                      </button>
                    </>
                  )}
                  {sub.pendingInterval === 'month' && <span className="tu-small tu-faint" style={{ display: 'block' }}>Monthly billing starts {fmtDate(sub.renewsOn)}.</span>}
                </dd>
                <dt>Price</dt>
                <dd>
                  <span className="dv-price">
                    <strong>{formatGBP(price)}</strong>
                    <small>{unit}, inc. VAT</small>
                  </span>
                  {yearly && <span className="tu-small tu-faint" style={{ display: 'block' }}>{formatGBP(Math.round((price / 12) * 100) / 100)} a month, {discount}% less than {formatGBP(monthly)} monthly</span>}
                </dd>
                {sub.startedOn && (
                  <>
                    <dt>Member since</dt>
                    <dd>{fmtDate(sub.startedOn)}</dd>
                  </>
                )}
                {(sub.renewsOn || status === 'past_due') && (
                  <>
                    <dt>{renewLabel}</dt>
                    <dd>{renewValue}</dd>
                  </>
                )}
              </dl>
            )}
          </Panel>

          <Panel
            title="Payment method"
            footer={
              <div className="tu-row" style={{ flex: 1 }}>
                <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setCardOpen(true)}>
                  {t('trader.updateCard')}
                </button>
              </div>
            }
          >
            {loading ? (
              <SkeletonRows rows={1} />
            ) : sub.card ? (
              <div className="tu-row" style={{ gap: 14 }}>
                <span className="tu-logo-box" style={{ width: 52, height: 36, borderRadius: 6, fontSize: 12 }} aria-hidden="true">
                  {sub.card.brand}
                </span>
                <div style={{ display: 'grid', flex: 1, minWidth: 0 }}>
                  <span className="tu-strong">
                    {sub.card.brand} ending {sub.card.last4}
                  </span>
                  {unpaid && sub.pastDueSince ? (
                    <span className="tu-small tu-danger">
                      Declined on {fmtDate(sub.pastDueSince)}. Expires {sub.card.exp}.
                    </span>
                  ) : (
                    <span className="tu-small tu-faint">Expires {sub.card.exp}</span>
                  )}
                </div>
              </div>
            ) : (
              <p className="tu-muted" style={{ margin: 0 }}>
                No card on file.
              </p>
            )}
          </Panel>
        </div>
      )}

      {canOfferUpgrade && !loading && <UpgradePanel status={status} onStart={() => setUpgradeMode('start')} />}

      {(!sponsored || invoices.length > 0) && (
        <Panel
          flush
          title="Invoices"
          actions={
            invoices.length > 0 && (
              <button
                type="button"
                className="lw-btn lw-btn-outline lw-btn-sm"
                onClick={() =>
                  downloadCSV(
                    invoices,
                    [
                      { key: 'id', label: 'Invoice' },
                      { label: 'Date', value: (i) => fmtDate(i.date) },
                      { label: 'Description', value: (i) => i.description || 'Monthly subscription' },
                      { label: 'Net (GBP)', value: (i) => (i.amount - i.vat).toFixed(2) },
                      { label: 'VAT (GBP)', value: (i) => i.vat.toFixed(2) },
                      { label: 'Total (GBP)', value: (i) => i.amount.toFixed(2) },
                      { key: 'status', label: 'Status' },
                    ],
                    'subscription-invoices.csv'
                  )
                }
              >
                <DownloadIcon size={16} /> {t('action.exportCsv')}
              </button>
            )
          }
        >
          {loading ? (
            <SkeletonRows rows={4} />
          ) : invoices.length === 0 ? (
            <EmptyState icon={ReceiptIcon} title="No invoices yet" text="Your first receipt appears here when the subscription starts." />
          ) : (
            <div className="pt-table-wrap">
              <table className="pt-table pt-table--stack">
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Invoice</th>
                    <th scope="col" className="num">
                      VAT
                    </th>
                    <th scope="col" className="num">
                      Total
                    </th>
                    <th scope="col">Status</th>
                    <th scope="col" className="num">
                      <span className="tu-faint">PDF</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td data-label="" className="tu-nowrap">
                        {fmtDate(inv.date)}
                      </td>
                      <td data-label="Invoice">
                        <span className="tu-nowrap tu-num">{inv.id}</span>
                        {inv.description && <span className="dv-inv-desc">{inv.description}</span>}
                      </td>
                      <td data-label="VAT" className="num tu-num tu-muted">
                        {formatGBP(inv.vat)}
                      </td>
                      <td data-label="Total" className="num tu-num tu-strong">
                        {formatGBP(inv.amount)}
                      </td>
                      <td data-label="Status">
                        <Badge tone={INV_TONE[inv.status] || 'neutral'}>{inv.status.charAt(0).toUpperCase() + inv.status.slice(1)}</Badge>
                      </td>
                      <td data-label="" className="num tu-mid">
                        <button
                          type="button"
                          className="lw-btn tu-btn-quiet lw-btn-sm"
                          style={{ width: 30, padding: 0, justifyContent: 'center' }}
                          aria-label={`Download ${inv.id} as PDF`}
                          title="Download PDF"
                          onClick={() => receipt(inv)}
                        >
                          <DownloadIcon size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}

      <ConfirmDialog
        open={!!switchTo}
        onClose={() => setSwitchTo(null)}
        title={switchTo === 'year' ? 'Switch to annual billing?' : sub.pendingInterval === 'month' ? 'Keep annual billing?' : 'Switch to monthly billing?'}
        description={
          switchTo === 'year'
            ? `You pay ${formatGBP(annualCharge)} a year instead of ${formatGBP(monthly * 12)}. The unused part of this month is credited against today's charge, and the plan renews in 12 months.`
            : sub.pendingInterval === 'month'
              ? `Your plan keeps renewing yearly at ${formatGBP(annualCharge)}.`
              : `Your paid year runs to ${fmtDate(sub.renewsOn)}. After that you pay ${formatGBP(monthly)} a month.`
        }
        confirmLabel={switchTo === 'year' ? 'Switch and pay' : 'Confirm'}
        error={switchError}
        onConfirm={() => {
          const res = setBillingInterval.silent(sub.pendingInterval === 'month' && switchTo === 'month' ? 'year' : switchTo);
          if (!res.ok) {
            setSwitchError(res.error);
            return;
          }
          setSwitchTo(null);
          showToast(switchTo === 'year' ? `Annual billing on. ${formatGBP(res.result?.charged || 0)} charged.` : 'Billing change saved');
        }}
      />
      {!sponsored && <CardDialog open={cardOpen} onClose={() => setCardOpen(false)} />}
      <UpgradeDialog mode={upgradeMode} packet={packet} onClose={() => setUpgradeMode(null)} onFix={() => setUpgradeMode('fix')} />
      <Dialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel at the end of this period?"
        description={`You keep leads and your storefront until ${fmtDate(sub.renewsOn)}. After that your profile leaves search.`}
        footer={
          <>
            <button type="button" className="lw-btn lw-btn-outline" onClick={() => setCancelOpen(false)}>
              Keep subscription
            </button>
            <button type="button" className="lw-btn lw-btn-primary" onClick={cancelNow}>
              {t('trader.cancelAtEnd')}
            </button>
          </>
        }
      >
        <p className="tu-muted" style={{ margin: 0 }}>
          Jobs already booked stay open so you can finish, invoice and get paid.
        </p>
      </Dialog>
    </div>
  );
}

// ---------- upgrade: offer ----------

function UpgradePanel({ status, onStart }) {
  const { rawState, myTrader } = useMarketplace();
  const q = upgradeQuote(rawState, myTrader);
  const canStart = ['active', 'past_due'].includes(status);
  return (
    <Panel
      title="Upgrade to Company account"
      description="Keep your ratings, reviews and job history. Verified like any company, then billed at the Company price."
      footer={
        <div className="tu-row" style={{ flex: 1, flexWrap: 'wrap', gap: 10 }}>
          <button type="button" className="lw-btn lw-btn-primary lw-btn-sm" disabled={!canStart} onClick={onStart}>
            Upgrade to Company
          </button>
          <span className="tu-small tu-faint">
            {canStart ? `Charged ${formatGBP(q.amount)} today, then ${formatGBP(q.company)}/month.` : 'Start your Individual subscription before upgrading.'}
          </span>
        </div>
      }
    >
      <div className="dv-upg">
        <ul className="dv-upg-list" aria-label="Company adds">
          {COMPANY_ADDS.map((f) => (
            <li key={f}>
              <CheckIcon size={14} />
              <span>{f}</span>
            </li>
          ))}
        </ul>
        <dl className="tu-dl tu-dl--ledger dv-upg-quote">
          <dt>Prorated charge today</dt>
          <dd>{formatGBP(q.amount)}</dd>
          <dt>Days left in this period</dt>
          <dd>{q.daysLeft}</dd>
          <dt>New monthly price</dt>
          <dd>
            {formatGBP(q.company)}
            <span className="tu-faint tu-small"> (was {formatGBP(q.individual)})</span>
          </dd>
        </dl>
      </div>
    </Panel>
  );
}

// ---------- upgrade: status ----------

const UPGRADE_STATUS = {
  pending_verification: { tone: 'info', label: 'With verification team' },
  ai_flagged: { tone: 'warn', label: 'Needs changes' },
  clarification: { tone: 'warn', label: 'More information needed' },
  rejected: { tone: 'danger', label: 'Rejected' },
  completed: { tone: 'ok', label: 'Completed' },
};

function UpgradeStatus({ upgrade, packet, planKey, onFix }) {
  const meta = UPGRADE_STATUS[upgrade.status];
  if (!meta) return null;
  // The welcome note fades after a month on the new plan
  if (upgrade.status === 'completed' && (planKey !== 'company' || (upgrade.completedAt && Date.now() - new Date(upgrade.completedAt) > 30 * DAY))) return null;
  const flags = packet?.aiScreeningResult?.flags || [];
  const notes = upgrade.note || packet?.manualReview?.notes || '';
  const charge = upgrade.proratedCharge != null ? formatGBP(upgrade.proratedCharge) : 'The prorated charge';
  const fixable = upgrade.status === 'ai_flagged' || upgrade.status === 'clarification';

  let body = null;
  if (upgrade.status === 'pending_verification') {
    body = (
      <p className="dv-upg-text">
        {upgrade.legalName || 'Your company'} passed AI screening{packet?.id ? ` (${packet.id})` : ''}. {charge} was charged on{' '}
        {fmtDate(upgrade.requestedAt)}. Your plan switches to Company as soon as our team approves the documents.
      </p>
    );
  } else if (upgrade.status === 'ai_flagged') {
    body = (
      <>
        <p className="dv-upg-text">AI screening could not accept your company documents. Fix these and resubmit, there is no extra charge:</p>
        <FlagList flags={flags} />
      </>
    );
  } else if (upgrade.status === 'clarification') {
    body = (
      <p className="dv-upg-text">
        Our verification team asked: <strong>{notes || 'Please check your company documents.'}</strong>
      </p>
    );
  } else if (upgrade.status === 'rejected') {
    body = (
      <p className="dv-upg-text">
        {notes ? `Reason: ${notes}. ` : ''}
        {charge} will be refunded to your card within 5 to 10 working days. You stay on the Individual plan and can apply again.
      </p>
    );
  } else if (upgrade.status === 'completed') {
    body = (
      <p className="dv-upg-text">
        You are on the Company plan{upgrade.legalName ? ` as ${upgrade.legalName}` : ''}. Your ratings, reviews and job history moved across.{' '}
        <Link className="tu-link" to="/trader/team">
          Add your team
        </Link>
      </p>
    );
  }

  return (
    <Panel
      title="Company upgrade"
      actions={<Badge tone={meta.tone}>{meta.label}</Badge>}
      footer={
        fixable && (
          <div className="tu-row" style={{ flex: 1 }}>
            <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={onFix}>
              Fix company documents
            </button>
          </div>
        )
      }
    >
      {body}
    </Panel>
  );
}

function FlagList({ flags }) {
  if (!flags?.length) return null;
  return (
    <ul className="dv-flag-list">
      {flags.map((f) => (
        <li key={f.code}>{f.text}</li>
      ))}
    </ul>
  );
}

// ---------- upgrade: dialog ----------

const PROOF_TYPES = ['Director listed at Companies House', 'Shareholder certificate', 'Employment contract', 'Letter of authority'];
const EMPTY_DOCS = {
  legalName: '',
  registrationNo: '',
  vatNumber: '',
  registeredAddress: '',
  incorporationCert: '',
  insurance: '',
  employmentProofType: PROOF_TYPES[0],
  employmentProof: '',
};
// AI flag codes → the field to highlight
const FLAG_FIELD = {
  company_number: 'registrationNo',
  incorporation_missing: 'incorporationCert',
  insurance_missing: 'insurance',
  authority_missing: 'employmentProof',
  vat_format: 'vatNumber',
};

function UpgradeDialog({ mode, packet, onClose, onFix }) {
  const { rawState, myTrader, startCompanyUpgrade, resubmitCompanyUpgrade } = useMarketplace();
  const open = !!mode;
  // start: confirm → packet → result; fix: packet → result
  const [step, setStep] = useState('confirm');
  const [docs, setDocs] = useState(EMPTY_DOCS);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const q = upgradeQuote(rawState, myTrader);
  const card = myTrader.subscription?.card;

  // Prefill from the submitted packet and mark the fields AI screening flagged
  const loadFix = () => {
    setResult(null);
    setDocs({ ...EMPTY_DOCS, ...(packet?.companyDocs || {}) });
    const flagged = {};
    (packet?.aiScreeningResult?.flags || []).forEach((f) => {
      if (FLAG_FIELD[f.code]) flagged[FLAG_FIELD[f.code]] = f.text;
    });
    setErrors(flagged);
    setStep('packet');
  };

  // Reset only when the dialog opens or switches mode, not on every store update
  useEffect(() => {
    if (!open) return;
    if (mode === 'fix') {
      loadFix();
    } else {
      setErrors({});
      setResult(null);
      setDocs({ ...EMPTY_DOCS });
      setStep('confirm');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode]);

  const set = (k) => (v) => {
    setDocs((d) => ({ ...d, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined, form: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!docs.legalName.trim()) e.legalName = 'Enter the name exactly as registered at Companies House.';
    if (!COMPANY_NUMBER_RE.test(docs.registrationNo.replace(/\s/g, ''))) e.registrationNo = 'Companies House numbers have 8 characters, like 09481276 or SC123456.';
    if (docs.vatNumber.trim() && !VAT_NUMBER_RE.test(docs.vatNumber.replace(/\s/g, ''))) e.vatNumber = 'VAT numbers look like GB123456789. Leave blank if not VAT registered.';
    if (!docs.registeredAddress.trim()) e.registeredAddress = 'Enter the registered office address.';
    if (!docs.incorporationCert) e.incorporationCert = 'Attach the Certificate of Incorporation.';
    if (!docs.insurance) e.insurance = 'Attach your Public Liability Insurance certificate.';
    if (!docs.employmentProof) e.employmentProof = 'Attach proof that you are a director or employee.';
    return e;
  };

  const submit = () => {
    const e = validate();
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) {
      document.getElementById(`upg-${first}`)?.focus();
      return;
    }
    const companyDocs = {
      ...docs,
      legalName: docs.legalName.trim(),
      registrationNo: docs.registrationNo.replace(/\s/g, '').toUpperCase(),
      vatNumber: docs.vatNumber.replace(/\s/g, '').toUpperCase(),
      registeredAddress: docs.registeredAddress.trim(),
    };
    const res = mode === 'fix' ? resubmitCompanyUpgrade.silent({ companyDocs }) : startCompanyUpgrade.silent({ companyDocs });
    if (!res.ok) {
      setErrors({ form: res.error });
      return;
    }
    setResult(res.result || {});
    setStep('result');
  };

  const passed = result?.status === 'AI_PASSED';
  let title = 'Upgrade to Company account';
  let description = null;
  let footer = null;
  if (step === 'confirm') {
    description = 'Step 1 of 2: confirm the prorated charge';
    footer = (
      <>
        <button type="button" className="lw-btn lw-btn-outline" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="lw-btn lw-btn-primary" onClick={() => setStep('packet')}>
          Continue to company details
        </button>
      </>
    );
  } else if (step === 'packet') {
    title = mode === 'fix' ? 'Fix company documents' : 'Company verification packet';
    description = mode === 'fix' ? 'Correct the flagged items and resubmit. No extra charge.' : 'Step 2 of 2: documents for our verification team';
    footer = (
      <>
        {mode === 'fix' ? (
          <button type="button" className="lw-btn lw-btn-outline" onClick={onClose}>
            Cancel
          </button>
        ) : (
          <button type="button" className="lw-btn lw-btn-outline" onClick={() => setStep('confirm')}>
            Back
          </button>
        )}
        <button type="button" className="lw-btn lw-btn-primary" onClick={submit}>
          {mode === 'fix' ? 'Resubmit documents' : `Pay ${formatGBP(q.amount)} and submit`}
        </button>
      </>
    );
  } else {
    title = passed ? 'Upgrade submitted' : 'Documents need changes';
    footer = passed ? (
      <button type="button" className="lw-btn lw-btn-primary" onClick={onClose}>
        Done
      </button>
    ) : (
      <>
        <button type="button" className="lw-btn lw-btn-outline" onClick={onClose}>
          Fix later
        </button>
        <button
          type="button"
          className="lw-btn lw-btn-primary"
          onClick={() => {
            // From a new upgrade this switches the dialog to fix mode (the effect loads the
            // packet); after a resubmit it is already in fix mode, so reload by hand
            if (mode === 'fix') loadFix();
            else onFix();
          }}
        >
          Fix company documents
        </button>
      </>
    );
  }

  return (
    <Dialog open={open} onClose={onClose} title={title} description={description} footer={footer} wide={step === 'packet'}>
      {step === 'confirm' && (
        <div className="tu-form">
          <dl className="tu-dl tu-dl--ledger">
            <dt>Company plan</dt>
            <dd>{formatGBP(q.company)}/month</dd>
            <dt>Individual plan (current)</dt>
            <dd>−{formatGBP(q.individual)}/month</dd>
            <dt>Difference for the {q.daysLeft} days left in this period</dt>
            <dd>
              {formatGBP(q.diff)} × {q.daysLeft}/30
            </dd>
            <dt className="tu-strong">Charged today, inc. VAT</dt>
            <dd className="tu-strong">{formatGBP(q.amount)}</dd>
          </dl>
          <p className="tu-small tu-muted" style={{ margin: 0 }}>
            Stripe charges {card ? `your ${card.brand} ending ${card.last4}` : 'your card on file'} when you submit the company details. From your next renewal you pay{' '}
            {formatGBP(q.company)}/month. If our team rejects the upgrade, the {formatGBP(q.amount)} is refunded.
          </p>
        </div>
      )}

      {step === 'packet' && (
        <div className="tu-form">
          {mode === 'fix' && <FlagList flags={packet?.aiScreeningResult?.flags} />}
          <div className="tu-form-2">
            <Field label="Registered company name" error={errors.legalName} htmlFor="upg-legalName">
              {(a) => <input {...a} className="lw-input" autoComplete="organization" value={docs.legalName} onChange={(e) => set('legalName')(e.target.value)} />}
            </Field>
            <Field label="Companies House number" error={errors.registrationNo} htmlFor="upg-registrationNo">
              {(a) => (
                <input
                  {...a}
                  className="lw-input tu-num"
                  placeholder="09481276"
                  autoCapitalize="characters"
                  maxLength={10}
                  value={docs.registrationNo}
                  onChange={(e) => set('registrationNo')(e.target.value)}
                />
              )}
            </Field>
          </div>
          <div className="tu-form-2">
            <Field label="VAT number" optional error={errors.vatNumber} htmlFor="upg-vatNumber">
              {(a) => <input {...a} className="lw-input tu-num" placeholder="GB123456789" autoCapitalize="characters" value={docs.vatNumber} onChange={(e) => set('vatNumber')(e.target.value)} />}
            </Field>
            <Field label="Registered office address" error={errors.registeredAddress} htmlFor="upg-registeredAddress">
              {(a) => <input {...a} className="lw-input" autoComplete="street-address" value={docs.registeredAddress} onChange={(e) => set('registeredAddress')(e.target.value)} />}
            </Field>
          </div>
          <div className="tu-form-2">
            <FileField id="upg-incorporationCert" label="Certificate of Incorporation" value={docs.incorporationCert} error={errors.incorporationCert} onChange={set('incorporationCert')} />
            <FileField id="upg-insurance" label="Public Liability Insurance" value={docs.insurance} error={errors.insurance} onChange={set('insurance')} />
          </div>
          <div className="tu-form-2">
            <Field label="Proof of employment or directorship" htmlFor="upg-employmentProofType">
              {(a) => (
                <select {...a} className="lw-select" value={docs.employmentProofType} onChange={(e) => set('employmentProofType')(e.target.value)}>
                  {PROOF_TYPES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <FileField id="upg-employmentProof" label="Proof document" value={docs.employmentProof} error={errors.employmentProof} onChange={set('employmentProof')} />
          </div>
          {errors.form && (
            <p className="pt-help is-error" role="alert" style={{ margin: 0 }}>
              {errors.form}
            </p>
          )}
        </div>
      )}

      {step === 'result' && (
        <div className="tu-form">
          {passed ? (
            <Banner tone="ok" title={mode === 'fix' ? 'Documents passed AI screening' : `Charged ${formatGBP(result.amount ?? q.amount)}. Documents passed AI screening.`}>
              They are now with our verification team. We will notify you when your Company plan is live.
            </Banner>
          ) : (
            <>
              <Banner tone="warn" title={mode === 'fix' ? 'AI screening still flagged your documents' : `Charged ${formatGBP(result.amount ?? q.amount)}. AI screening flagged your documents.`}>
                Fix these and resubmit. There is no extra charge.
              </Banner>
              <FlagList flags={result?.flags} />
            </>
          )}
        </div>
      )}
    </Dialog>
  );
}

/** Mocked upload: keeps the chosen file's name only */
function FileField({ id, label, value, error, onChange }) {
  return (
    <Field label={label} error={error} help={value ? `Attached: ${value}` : 'PDF, JPG or PNG'} htmlFor={id}>
      {(a) => <input {...a} type="file" className="lw-input dv-file" accept=".pdf,image/*" onChange={(e) => onChange(e.target.files?.[0]?.name || value)} />}
    </Field>
  );
}

function CardDialog({ open, onClose }) {
  const { t } = useTranslation();
  const { updateCard, showToast } = useMarketplace();
  const [c, setC] = useState({ number: '', exp: '', cvc: '' });
  const [errors, setErrors] = useState({});

  const submit = () => {
    const e = {};
    if (c.number.replace(/\s/g, '').length !== 16) e.number = 'Enter the 16-digit card number.';
    if (!/^\d{2}\/\d{2}$/.test(c.exp)) e.exp = 'Use MM/YY.';
    if (!/^\d{3,4}$/.test(c.cvc)) e.cvc = '3 digits on the back.';
    setErrors(e);
    if (Object.keys(e).length) return;
    const res = updateCard.silent({ number: c.number, exp: c.exp });
    if (res.ok) {
      showToast('Card updated');
      setC({ number: '', exp: '', cvc: '' });
      onClose();
    } else setErrors({ number: res.error });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('trader.updateCard')}
      description="Used for your next renewal. Test card: 4242 4242 4242 4242."
      footer={
        <>
          <button type="button" className="lw-btn lw-btn-outline" onClick={onClose}>
            {t('action.cancel')}
          </button>
          <button type="button" className="lw-btn lw-btn-primary" onClick={submit}>
            Save card
          </button>
        </>
      }
    >
      <div className="tu-form">
        <Field label={t('trader.cardNumber')} error={errors.number} htmlFor="uc-number">
          {(a) => <input {...a} className="lw-input tu-num" autoComplete="cc-number" inputMode="numeric" value={c.number} onChange={(e) => setC({ ...c, number: formatCardNumber(e.target.value) })} />}
        </Field>
        <div className="tu-form-2">
          <Field label={t('trader.expiry')} error={errors.exp} htmlFor="uc-exp">
            {(a) => <input {...a} className="lw-input tu-num" autoComplete="cc-exp" inputMode="numeric" placeholder="MM/YY" value={c.exp} onChange={(e) => setC({ ...c, exp: formatExpiry(e.target.value) })} />}
          </Field>
          <Field label={t('trader.cvc')} error={errors.cvc} htmlFor="uc-cvc">
            {(a) => <input {...a} className="lw-input tu-num" autoComplete="cc-csc" inputMode="numeric" maxLength={4} value={c.cvc} onChange={(e) => setC({ ...c, cvc: e.target.value.replace(/\D/g, '') })} />}
          </Field>
        </div>
      </div>
    </Dialog>
  );
}
