// Embedded Klarna checkout (spec §4.2): Pay now, Pay in 30 days, Pay in 3.
// Frontend stand-in for the Klarna Payments widget; the API will return the
// real session and confirm settlement by webhook.

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckIcon, LockIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { Dialog, Spinner, splitInThree } from '../../portal/ui';
import { formatGBP } from '../../utils/formatters';
import { fmtDate, isoAhead } from '../../utils/time';

const OPTIONS = ['paynow', 'pay30', 'split3'];

export default function KlarnaCheckout({ job, open, onClose }) {
  const { t } = useTranslation();
  const { payInvoice } = useMarketplace();
  const [option, setOption] = useState(job?.klarna?.option || 'paynow');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [paidRef, setPaidRef] = useState('');

  useEffect(() => {
    if (open) {
      setOption(OPTIONS.includes(job?.klarna?.option) ? job.klarna.option : 'paynow');
      setError('');
      setPaidRef('');
      setBusy(false);
    }
  }, [open, job?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!job?.invoice) return null;
  const amount = job.invoice.amount;
  const parts = splitInThree(amount);
  const in30 = fmtDate(isoAhead({ days: 30 }));

  const pay = () => {
    setBusy(true);
    setError('');
    // Stand-in for the Klarna authorisation round-trip
    setTimeout(() => {
      const res = payInvoice.silent(job.id, option);
      setBusy(false);
      if (res.ok) setPaidRef(res.result.ref);
      else setError(res.error);
    }, 900);
  };

  const describe = {
    paynow: { title: t('klarna.paynow'), sub: `${formatGBP(amount)} today from your card or bank.` },
    pay30: { title: t('klarna.pay30'), sub: `${formatGBP(amount)} due ${in30}. No interest, no fees if paid on time.` },
    split3: { title: t('klarna.split3'), sub: `3 payments of about ${formatGBP(parts[0])}, every 30 days.` },
  };

  return (
    <Dialog
      open={open}
      onClose={busy ? () => {} : onClose}
      title={paidRef ? 'Payment complete' : `Pay invoice ${job.invoice.number}`}
      description={paidRef ? undefined : `${job.traderName}, ${job.title}`}
      footer={
        paidRef ? (
          <button type="button" className="lw-btn lw-btn-primary" onClick={onClose}>
            Done
          </button>
        ) : (
          <>
            <button type="button" className="lw-btn lw-btn-outline" onClick={onClose} disabled={busy}>
              {t('action.cancel')}
            </button>
            <button type="button" className="lw-btn lw-btn-primary" onClick={pay} aria-busy={busy || undefined} disabled={busy}>
              {busy ? <Spinner /> : <LockIcon size={16} />} Pay {formatGBP(amount)} with Klarna
            </button>
          </>
        )
      }
    >
      {paidRef ? (
        <div className="pt-stack">
          <div className="pt-banner pt-banner--ok" role="status">
            <CheckIcon size={18} />
            <div className="pt-banner-body">
              <strong>{formatGBP(amount)} paid with Klarna</strong>
              <p>
                Reference {paidRef}. {job.traderName} has been told and their payout is processing. You can now leave a verified review.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="pt-stack">
          <div className="pt-row" style={{ justifyContent: 'space-between' }}>
            <span className="pt-klarna-mark">Klarna.</span>
            <span className="pt-muted pt-small">Invoice total, inc. VAT</span>
          </div>
          <div className="cu-pay-total pt-num">{formatGBP(amount)}</div>
          <fieldset className="pt-choices" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="visually-hidden">Choose how to pay</legend>
            {OPTIONS.map((o) => (
              <label key={o} className="pt-choice">
                <input type="radio" name={`klarna-${job.id}`} value={o} checked={option === o} onChange={() => setOption(o)} disabled={busy} />
                <span className="pt-choice-body" style={{ flex: 1 }}>
                  <strong>{describe[o].title}</strong>
                  <span>{describe[o].sub}</span>
                  {o === 'split3' && option === 'split3' && (
                    <span className="pt-plan" aria-label="Payment schedule">
                      {parts.map((p, i) => (
                        <span key={i}>
                          {i === 0 ? 'Today' : fmtDate(isoAhead({ days: 30 * i }))}
                          <b>{formatGBP(p)}</b>
                        </span>
                      ))}
                    </span>
                  )}
                </span>
              </label>
            ))}
          </fieldset>
          {error && (
            <p className="pt-help is-error" role="alert" style={{ margin: 0 }}>
              {error}
            </p>
          )}
          <p className="pt-muted pt-small" style={{ margin: 0 }}>
            Paying through Local Workman confirms the work is complete and lets you leave a verified review. Klarna may run a soft credit check for Pay in 30 days and Pay in 3.
          </p>
        </div>
      )}
    </Dialog>
  );
}
