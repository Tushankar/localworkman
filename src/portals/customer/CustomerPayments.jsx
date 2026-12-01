import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { DownloadIcon, ReceiptIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { Badge, EmptyState, PageHead, Panel, SkeletonRows, StatRow, useLoad } from '../../portal/ui';
import { selectMyJobs } from '../../store';
import { downloadCSV, downloadInvoicePDF } from '../../utils/exporters';
import { formatGBP, KLARNA_LABELS } from '../../utils/formatters';
import { fmtDate } from '../../utils/time';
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

      <Panel title={t('customer.due')} flush>
        {loading ? (
          <SkeletonRows rows={2} />
        ) : due.length === 0 ? (
          <EmptyState icon={ReceiptIcon} title="Nothing to pay" text="When a trader finishes a job, their invoice appears here. It always matches the price you locked." />
        ) : (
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
                {due.map((j, i) => (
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
                      <button type="button" className={`lw-btn lw-btn-sm ${i === 0 ? 'lw-btn-primary' : 'lw-btn-outline'}`} onClick={() => setPayJobId(j.id)}>
                        {t('customer.payKlarna')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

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
