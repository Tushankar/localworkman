import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { DownloadIcon, ReceiptIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { Badge, EmptyState, PageHead, Panel, SkeletonRows, StatRow, useLoad } from '../../portal/ui';
import { selectMyJobs } from '../../store';
import { downloadCSV, downloadInvoicePDF } from '../../utils/exporters';
import { formatGBP, KLARNA_LABELS, splitInThree } from '../../utils/formatters';
import { fmtDate, isoAhead } from '../../utils/time';
import KlarnaCheckout from './KlarnaCheckout';

const PAID_CSV = [
  { label: 'Invoice', value: (j) => j.invoice.number },
  { label: 'Job', value: (j) => j.id },
  { label: 'Title', value: (j) => j.title },
  { label: 'Trader', value: (j) => j.traderName },
  { label: 'Amount (GBP)', value: (j) => j.invoice.amount.toFixed(2) },
  { label: 'Klarna option', value: (j) => KLARNA_LABELS[j.klarna?.option] || '' },
  { label: 'Klarna ref', value: (j) => j.klarna?.ref || '' },
  { label: 'Status', value: (j) => j.klarna?.status || '' },
  { label: 'Paid', value: (j) => j.klarna?.paidAt || '' },
];

export default function CustomerPayments() {
  const { t } = useTranslation();
  const { rawState } = useMarketplace();
  const jobs = useSelector(selectMyJobs);
  const loading = useLoad('customer-payments');
  const [payJobId, setPayJobId] = useState(null);

  const { due, paid } = useMemo(
    () => ({
      due: jobs.filter((j) => j.invoice?.status === 'DUE').sort((a, b) => new Date(a.invoice.dueAt) - new Date(b.invoice.dueAt)),
      paid: jobs.filter((j) => j.invoice?.status === 'PAID').sort((a, b) => new Date(b.klarna?.paidAt || 0) - new Date(a.klarna?.paidAt || 0)),
    }),
    [jobs]
  );
  const payJob = jobs.find((j) => j.id === payJobId);
  const traderOf = (j) => rawState.traders.find((tr) => tr.id === j.traderId);
  const sum = (list) => list.reduce((s, j) => s + j.invoice.amount, 0);

  return (
    <>
      <PageHead
        title={t('customer.paymentsTitle')}
        description="Invoices are issued in the platform once work is done, and paid securely with Klarna."
        actions={
          <button type="button" className="lw-btn lw-btn-outline" disabled={!paid.length} onClick={() => downloadCSV(paid, PAID_CSV, 'local-workman-payments.csv')}>
            <DownloadIcon size={16} /> {t('action.exportCsv')}
          </button>
        }
      />
      {!loading && (
        <StatRow
          items={[
            { label: t('customer.invoicesDue'), value: formatGBP(sum(due)), sub: `${due.length} ${due.length === 1 ? 'invoice' : 'invoices'}` },
            { label: t('customer.paidKlarna'), value: formatGBP(sum(paid.filter((j) => j.klarna?.status === 'PAID'))) },
            { label: 'Refunded', value: formatGBP(paid.reduce((n, j) => n + (j.klarna?.refundedAmount ?? (j.klarna?.status === 'REFUNDED' ? j.invoice?.amount || 0 : 0)), 0)) },
          ]}
        />
      )}

      {loading ? (
        <div className="pt-panel">
          <SkeletonRows rows={3} />
        </div>
      ) : due.length === 0 ? (
        <div className="pt-panel">
          <EmptyState icon={ReceiptIcon} title="Nothing to pay" text="When a trader finishes a job, their invoice appears here. It always matches the price you locked." />
        </div>
      ) : (
        <DueInvoice job={due[0]} trader={traderOf(due[0])} vatRate={rawState.settings.vatRate} onPay={() => setPayJobId(due[0].id)} />
      )}

      {!loading && due.length > 1 && (
      <Panel title={`${due.length - 1} more ${due.length - 1 === 1 ? 'invoice' : 'invoices'} due`} flush>
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack">
              <thead>
                <tr>
                  <th scope="col">{t('customer.col.invoice')}</th>
                  <th scope="col">{t('customer.col.trader')}</th>
                  <th scope="col">{t('customer.col.dueDate')}</th>
                  <th scope="col" className="num">{t('customer.col.amount')}</th>
                  <th scope="col" className="num"><span className="visually-hidden">Action</span></th>
                </tr>
              </thead>
              <tbody>
                {due.slice(1).map((j) => (
                  <tr key={j.id}>
                    <td data-label="">
                      <div className="pt-cell-title">
                        <Link to={`/customer/jobs/${j.id}`}>{j.invoice.number}</Link>
                        <span>{j.title}</span>
                      </div>
                    </td>
                    <td data-label={t('customer.col.trader')}>{j.traderName}</td>
                    <td data-label={t('customer.col.dueDate')}>{fmtDate(j.invoice.dueAt)}</td>
                    <td data-label={t('customer.col.amount')} className="num pt-strong">{formatGBP(j.invoice.amount)}</td>
                    <td data-label="" className="num">
                      <button type="button" className="lw-btn lw-btn-sm lw-btn-outline" onClick={() => setPayJobId(j.id)}>
                        {t('customer.payKlarna')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
      </Panel>
      )}

      <Panel title={t('customer.paid')} flush>
        {loading ? (
          <SkeletonRows rows={3} />
        ) : paid.length === 0 ? (
          <EmptyState title="No payments yet" text="Receipts and VAT invoices for paid jobs are kept here to download any time." />
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack">
              <thead>
                <tr>
                  <th scope="col">{t('customer.col.invoice')}</th>
                  <th scope="col">{t('customer.col.trader')}</th>
                  <th scope="col">Klarna</th>
                  <th scope="col">{t('customer.col.paidOn')}</th>
                  <th scope="col" className="num">{t('customer.col.amount')}</th>
                  <th scope="col" className="num"><span className="visually-hidden">Download</span></th>
                </tr>
              </thead>
              <tbody>
                {paid.map((j) => (
                  <tr key={j.id}>
                    <td data-label="">
                      <div className="pt-cell-title">
                        <Link to={`/customer/jobs/${j.id}`}>{j.invoice.number}</Link>
                        <span>{j.klarna?.ref}</span>
                      </div>
                    </td>
                    <td data-label={t('customer.col.trader')}>{j.traderName}</td>
                    <td data-label="Klarna">
                      {j.klarna?.status === 'REFUNDED' ? <Badge tone="warn">Refunded</Badge> : j.klarna?.refundedAmount ? <Badge tone="warn">{formatGBP(j.klarna.refundedAmount)} refunded</Badge> : KLARNA_LABELS[j.klarna?.option] || 'Klarna'}
                    </td>
                    <td data-label={t('customer.col.paidOn')}>{fmtDate(j.klarna?.paidAt)}</td>
                    <td data-label={t('customer.col.amount')} className="num">{formatGBP(j.invoice.amount)}</td>
                    <td data-label="" className="num">
                      <button type="button" className="lw-btn pt-btn-ghost lw-btn-sm" onClick={() => downloadInvoicePDF(j, traderOf(j), rawState.settings.vatRate)}>
                        <DownloadIcon size={14} /> {t('customer.invoicePdf')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <KlarnaCheckout job={payJob} open={!!payJob} onClose={() => setPayJobId(null)} />
    </>
  );
}

/** The invoice that is due, itemised, beside the three ways to pay it. */
function DueInvoice({ job, trader, vatRate, onPay }) {
  const amount = job.invoice.amount;
  const parts = splitInThree(amount);
  const p = job.proposal;
  const lines = p && p.base + p.parts === amount ? [['Labour', p.base], ['Parts', p.parts]] : [];
  return (
    <section className="cu-due" aria-labelledby="cu-due-h">
      <div className="cu-due-invoice">
        <div className="cu-due-head">
          <h2 id="cu-due-h">Invoice {job.invoice.number}</h2>
          <span className="cu-due-date">Due {fmtDate(job.invoice.dueAt)}</span>
        </div>
        <p className="cu-due-sub">
          {job.traderName}, {job.title}. Issued {fmtDate(job.invoice.issuedAt)}.
        </p>
        <table className="cu-sum">
          <tbody>
            {lines.map(([label, v]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{formatGBP(v)}</td>
              </tr>
            ))}
            <tr className="cu-sum-total">
              <th scope="row">Total inc. VAT</th>
              <td>{formatGBP(amount)}</td>
            </tr>
          </tbody>
        </table>
        {p?.status === 'LOCKED' && (
          <p className="cu-due-sub">
            Matches quote v{p.version}
            {p.notes ? `. ${p.notes}` : '.'}
          </p>
        )}
        <div className="cu-rail-links">
          <button type="button" className="pt-link cu-linkbtn" onClick={() => downloadInvoicePDF(job, trader, vatRate)}>
            Download invoice (PDF)
          </button>
          <Link to={`/customer/jobs/${job.id}`}>Open the job</Link>
        </div>
      </div>
      <div className="cu-due-pay">
        <h3>Three ways to pay with Klarna</h3>
        <dl className="cu-pay-ways">
          <dt>Pay now</dt>
          <dd>{formatGBP(amount)} today, by card or bank.</dd>
          <dt>Pay in 30 days</dt>
          <dd>
            {formatGBP(amount)} due {fmtDate(isoAhead({ days: 30 }))}. No interest, no fees if paid on time.
          </dd>
          <dt>Pay in 3</dt>
          <dd>3 payments of about {formatGBP(parts[0])}, every 30 days.</dd>
        </dl>
        <button type="button" className="lw-btn lw-btn-primary cu-due-btn" onClick={onPay}>
          Choose how to pay {formatGBP(amount)}
        </button>
        <p className="cu-due-note">
          Paying through Local Workman confirms the work is complete and lets you leave a verified review. Klarna may run a soft credit check for Pay in 30 days and Pay in 3.
        </p>
      </div>
    </section>
  );
}
