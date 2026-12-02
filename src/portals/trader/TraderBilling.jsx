import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CardIcon, DownloadIcon, ReceiptIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { effectiveSubscription, graceDaysLeft } from '../../services/marketplaceService';
import { downloadCSV, downloadTablePDF } from '../../utils/exporters';
import { formatGBP } from '../../utils/formatters';
import { fmtDate } from '../../utils/time';
import { Badge, Banner, Dialog, EmptyState, Field, PageHead, Panel, SkeletonRows, useLoad } from '../../portal/ui';
import { SubBadge } from '../../portal/badges';
import { formatCardNumber, formatExpiry } from './common';

const INV_TONE = { paid: 'ok', failed: 'danger', void: 'off', open: 'warn' };

export default function TraderBilling() {
  const { t } = useTranslation();
  const { myTrader, rawState, retryPayment, setCancelAtPeriodEnd, simulateFailedRenewal, showToast } = useMarketplace();
  const loading = useLoad('trader-billing');
  const [cardOpen, setCardOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [undo, setUndo] = useState(false);
  const undoTimer = useRef(null);
  useEffect(() => () => clearTimeout(undoTimer.current), []);

  const sub = myTrader.subscription || {};
  const status = effectiveSubscription(myTrader, rawState.settings);
  const days = graceDaysLeft(myTrader, rawState.settings);
  const price = rawState.settings.subscriptionPrice;
  const invoices = sub.invoices || [];
  const hasFailed = invoices.some((i) => i.status === 'failed');

  const receipt = (inv) =>
    downloadTablePDF({
      title: `Subscription receipt ${inv.id}`,
      subtitle: `${myTrader.name}, ${fmtDate(inv.date)}`,
      columns: [
        { key: 'item', label: 'Item' },
        { key: 'amount', label: 'Amount' },
      ],
      rows: [
        { item: 'Local Workman Trader subscription, 1 month', amount: formatGBP(inv.amount - inv.vat) },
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

  return (
    <>
      <PageHead title={t('nav.billing')} description={`Your £${price} monthly subscription, billed by Stripe. No lead fees, no commission.`} />
      {status === 'past_due' && (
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
      {status === 'paused' && (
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

      <div className="pt-grid pt-grid--2">
        <Panel
          title="Subscription"
          actions={<SubBadge status={status} />}
          footer={
            !loading && (
              sub.cancelAtPeriodEnd ? (
                <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setCancelAtPeriodEnd(false)}>
                  {t('trader.resume')}
                </button>
              ) : (
                <button type="button" className="lw-btn pt-btn-danger lw-btn-sm" onClick={() => setCancelOpen(true)}>
                  {t('trader.cancelAtEnd')}
                </button>
              )
            )
          }
        >
          {loading ? (
            <SkeletonRows rows={2} />
          ) : (
            <dl className="pt-dl">
              <dt>Plan</dt>
              <dd>Local Workman Trader, monthly</dd>
              <dt>Price</dt>
              <dd className="pt-num">{formatGBP(price)} inc. VAT</dd>
              <dt>Member since</dt>
              <dd>{fmtDate(sub.startedOn)}</dd>
              <dt>{sub.cancelAtPeriodEnd ? 'Ends on' : status === 'past_due' || status === 'paused' ? 'Was due' : 'Renews on'}</dt>
              <dd>{fmtDate(sub.renewsOn)}</dd>
            </dl>
          )}
        </Panel>
        <Panel
          title="Payment method"
          actions={
            <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setCardOpen(true)}>
              {t('trader.updateCard')}
            </button>
          }
        >
          {loading ? (
            <SkeletonRows rows={2} />
          ) : (
            <>
              {sub.card ? (
                <div className="tr-card-row">
                  <CardIcon size={22} />
                  <div className="pt-cell-title">
                    <strong>
                      {sub.card.brand} ending {sub.card.last4}
                    </strong>
                    <span>Expires {sub.card.exp}</span>
                  </div>
                </div>
              ) : (
                <p className="pt-muted" style={{ margin: 0 }}>No card on file.</p>
              )}
              <p className="pt-panel-foot-note pt-muted pt-small">
                Charged on the renewal date each month. A VAT receipt is emailed and listed below.
              </p>
            </>
          )}
        </Panel>
      </div>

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
                    { label: 'Net (GBP)', value: (i) => (i.amount - i.vat).toFixed(2) },
                    { label: 'VAT (GBP)', value: (i) => i.vat.toFixed(2) },
                    { label: 'Total (GBP)', value: (i) => i.amount.toFixed(2) },
                    { key: 'status', label: 'Status' },
                  ],
                  'subscription-invoices.csv'
                )
              }
            >
              <DownloadIcon size={14} /> {t('action.exportCsv')}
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
                  <th scope="col" className="num">VAT</th>
                  <th scope="col" className="num">Total</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="num">
                    <span className="visually-hidden">Receipt</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td data-label="">
                      <span className="pt-strong">{fmtDate(inv.date)}</span>
                    </td>
                    <td data-label="Invoice">{inv.id}</td>
                    <td data-label="VAT" className="num">
                      {formatGBP(inv.vat)}
                    </td>
                    <td data-label="Total" className="num">
                      {formatGBP(inv.amount)}
                    </td>
                    <td data-label="Status">
                      <Badge tone={INV_TONE[inv.status] || 'neutral'}>{inv.status.charAt(0).toUpperCase() + inv.status.slice(1)}</Badge>
                    </td>
                    <td data-label="" className="num">
                      <button type="button" className="lw-btn pt-btn-ghost lw-btn-sm" onClick={() => receipt(inv)}>
                        <DownloadIcon size={14} /> PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {status === 'active' && !hasFailed && (
        <p className="tr-demo">
          <button type="button" className="lw-btn pt-btn-ghost lw-btn-sm" onClick={() => simulateFailedRenewal()}>
            Demo: fail next renewal
          </button>
        </p>
      )}

      <CardDialog open={cardOpen} onClose={() => setCardOpen(false)} />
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
        <p className="pt-muted" style={{ margin: 0 }}>Jobs already booked stay open so you can finish, invoice and get paid.</p>
      </Dialog>
    </>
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
      <div className="pt-form">
        <Field label={t('trader.cardNumber')} error={errors.number} htmlFor="uc-number">
          {(a) => <input {...a} className="lw-input pt-num" autoComplete="cc-number" inputMode="numeric" value={c.number} onChange={(e) => setC({ ...c, number: formatCardNumber(e.target.value) })} />}
        </Field>
        <div className="pt-form-row">
          <Field label={t('trader.expiry')} error={errors.exp} htmlFor="uc-exp">
            {(a) => <input {...a} className="lw-input pt-num" autoComplete="cc-exp" inputMode="numeric" placeholder="MM/YY" value={c.exp} onChange={(e) => setC({ ...c, exp: formatExpiry(e.target.value) })} />}
          </Field>
          <Field label={t('trader.cvc')} error={errors.cvc} htmlFor="uc-cvc">
            {(a) => <input {...a} className="lw-input pt-num" autoComplete="cc-csc" inputMode="numeric" maxLength={4} value={c.cvc} onChange={(e) => setC({ ...c, cvc: e.target.value.replace(/\D/g, '') })} />}
          </Field>
        </div>
      </div>
    </Dialog>
  );
}
