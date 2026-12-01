import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { FileIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { ACCOUNT_TYPES, effectiveSubscription } from '../../services/marketplaceService';
import { downloadCSV, downloadTablePDF } from '../../utils/exporters';
import { formatGBP, KLARNA_LABELS } from '../../utils/formatters';
import { fmtDate, fmtDateTime } from '../../utils/time';
import { Badge, EmptyState, PageHead, Panel, SkeletonRows, StatRow, Tabs, useLoad, useUrlState } from '../../portal/ui';
import { ExportButtons, SUB_TONE, sum, useSubLabel } from './adminKit';

const monthKey = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
const monthLabel = (key) => new Date(`${key}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

function Table({ columns, rows, empty }) {
  if (!rows.length) return <EmptyState icon={FileIcon} title={empty} text="Change the filter, or check back once there is activity." />;
  return (
    <div className="pt-table-wrap">
      <table className="pt-table pt-table--stack">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.label} className={c.num ? 'num' : ''}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id || i}>
              {columns.map((c, ci) => (
                <td key={c.label} data-label={ci === 0 ? '' : c.label} className={c.num ? 'num' : ''}>
                  {c.render ? c.render(r) : c.value ? c.value(r) : r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminReports() {
  const { t } = useTranslation();
  const { rawState: s } = useMarketplace();
  const subLabel = useSubLabel();
  const [tab, setTab] = useUrlState('report', 'subscriptions');
  const [month, setMonth] = useUrlState('month', 'all');
  const loading = useLoad(`admin-report-${tab}`);

  const ledger = useMemo(
    () =>
      s.traders
        .flatMap((tr) => (tr.subscription?.invoices || []).map((inv) => ({ ...inv, trader: tr.name, traderId: tr.id })))
        .sort((a, b) => new Date(b.date) - new Date(a.date)),
    [s.traders]
  );
  const months = [...new Set(ledger.map((r) => monthKey(r.date)))];
  const ledgerRows = month === 'all' ? ledger : ledger.filter((r) => monthKey(r.date) === month);

  const klarna = useMemo(
    () =>
      s.jobs
        .filter((j) => j.klarna?.status === 'PAID' || j.klarna?.status === 'REFUNDED')
        .map((j) => ({ id: j.id, invoice: j.invoice?.number, amount: j.invoice?.amount || 0, option: j.klarna.option, ref: j.klarna.ref, paidAt: j.klarna.paidAt, payout: j.klarna.payoutStatus, status: j.klarna.status, trader: j.traderName }))
        .sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt)),
    [s.jobs]
  );

  const signups = useMemo(() => {
    const m = {};
    s.users
      .filter((u) => u.role !== 'admin')
      .forEach((u) => {
        const k = monthKey(u.joined);
        m[k] = m[k] || { month: k, customers: 0, traders: 0 };
        m[k][u.role === 'trader' ? 'traders' : 'customers'] += 1;
      });
    return Object.values(m).sort((a, b) => b.month.localeCompare(a.month));
  }, [s.users]);

  const traderStatus = ['active', 'past_due', 'paused', 'incomplete', 'canceled'].map((k) => ({
    id: k,
    status: k,
    count: s.traders.filter((tr) => effectiveSubscription(tr, s.settings) === k).length,
    sole: s.traders.filter((tr) => effectiveSubscription(tr, s.settings) === k && (tr.accountType || 'sole_trader') === 'sole_trader').length,
    company: s.traders.filter((tr) => effectiveSubscription(tr, s.settings) === k && tr.accountType === 'company').length,
  }));

  const ledgerCols = [
    { label: 'Date', value: (r) => fmtDate(r.date) },
    { key: 'trader', label: 'Trader' },
    { key: 'id', label: 'Stripe invoice' },
    { label: 'Amount', num: true, value: (r) => formatGBP(r.amount) },
    { label: 'VAT', num: true, value: (r) => formatGBP(r.vat) },
    { label: 'Status', value: (r) => r.status, render: (r) => <Badge tone={r.status === 'paid' ? 'ok' : r.status === 'failed' ? 'danger' : 'off'}>{r.status}</Badge> },
  ];
  const klarnaCols = [
    { key: 'invoice', label: 'Invoice' },
    { key: 'trader', label: 'Trader' },
    { label: 'Amount', num: true, value: (r) => formatGBP(r.amount) },
    { label: 'Option', value: (r) => KLARNA_LABELS[r.option] || r.option },
    { key: 'ref', label: 'Klarna ref' },
    { label: 'Paid', value: (r) => fmtDateTime(r.paidAt) },
    { label: 'Payout', value: (r) => (r.status === 'REFUNDED' ? 'refunded' : r.payout === 'paid_out' ? 'paid out' : r.payout || '') },
  ];
  const signupCols = [
    { label: 'Month', value: (r) => monthLabel(r.month) },
    { key: 'customers', label: 'New customers', num: true },
    { key: 'traders', label: 'New traders', num: true },
  ];

  const exporters = {
    subscriptions: { rows: ledgerRows, cols: ledgerCols, name: `subscription-ledger${month === 'all' ? '' : `-${month}`}`, title: `Subscription revenue ledger${month === 'all' ? '' : `, ${monthLabel(month)}`}` },
    klarna: { rows: klarna, cols: klarnaCols, name: 'klarna-processing', title: 'Klarna processing summary' },
    users: { rows: signups, cols: signupCols, name: 'user-signups', title: 'Sign-ups by month' },
  };
  const ex = exporters[tab] || exporters.subscriptions;
  const plain = ex.cols.map((c) => ({ label: c.label, key: c.key, value: c.value }));

  const byOption = Object.keys(KLARNA_LABELS).map((k) => ({ k, total: sum(klarna.filter((r) => r.option === k && r.status === 'PAID'), (r) => r.amount), n: klarna.filter((r) => r.option === k).length }));

  return (
    <>
      <PageHead
        title={t('admin.reports')}
        description="Revenue, Klarna settlements and user growth, ready for accounting and HMRC VAT returns."
        actions={
          <ExportButtons
            onCsv={() => downloadCSV(ex.rows, plain, `${ex.name}.csv`)}
            onPdf={() => downloadTablePDF({ title: ex.title, columns: plain, rows: ex.rows, filename: `${ex.name}.pdf` })}
          />
        }
      />
      <Tabs
        label="Report"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'subscriptions', label: 'Subscription ledger' },
          { value: 'klarna', label: 'Klarna processing' },
          { value: 'users', label: 'User metrics' },
        ]}
      />

      {tab === 'subscriptions' && (
        <>
          <StatRow
            items={[
              { label: 'Collected', value: formatGBP(sum(ledgerRows.filter((r) => r.status === 'paid'), (r) => r.amount)) },
              { label: 'Of which VAT', value: formatGBP(sum(ledgerRows.filter((r) => r.status === 'paid'), (r) => r.vat)) },
              { label: 'Failed payments', value: ledgerRows.filter((r) => r.status === 'failed').length },
              { label: 'Invoices', value: ledgerRows.length },
            ]}
          />
          <Panel
            title="Stripe subscription invoices"
            flush
            actions={
              <>
                <label className="visually-hidden" htmlFor="rep-month">
                  Month
                </label>
                <select id="rep-month" className="lw-select" style={{ width: 'auto' }} value={month} onChange={(e) => setMonth(e.target.value)}>
                  <option value="all">All months</option>
                  {months.map((m) => (
                    <option key={m} value={m}>
                      {monthLabel(m)}
                    </option>
                  ))}
                </select>
              </>
            }
          >
            {loading ? <SkeletonRows rows={6} /> : <Table columns={ledgerCols} rows={ledgerRows} empty="No subscription invoices for this month" />}
          </Panel>
        </>
      )}

      {tab === 'klarna' && (
        <>
          <dl className="pt-stats">
            {byOption.map((o) => (
              <div className="pt-stat" key={o.k}>
                <dt>
                  {KLARNA_LABELS[o.k]}, {o.n} payment{o.n === 1 ? '' : 's'}
                </dt>
                <dd>{formatGBP(o.total)}</dd>
              </div>
            ))}
            <div className="pt-stat">
              <dt>Awaiting payout release</dt>
              <dd>{klarna.filter((r) => r.payout === 'processing' && r.status === 'PAID').length}</dd>
            </div>
          </dl>
          <Panel title="Settled invoices" description="Settled through Klarna webhooks on the platform." flush>
            {loading ? <SkeletonRows rows={4} /> : <Table columns={klarnaCols} rows={klarna} empty="No Klarna payments yet" />}
          </Panel>
        </>
      )}

      {tab === 'users' && (
        <>
          <StatRow
            items={[
              { label: 'Customer accounts', value: s.users.filter((u) => u.role === 'customer').length },
              { label: ACCOUNT_TYPES.sole_trader, value: s.traders.filter((tr) => (tr.accountType || 'sole_trader') === 'sole_trader').length },
              { label: ACCOUNT_TYPES.company, value: s.traders.filter((tr) => tr.accountType === 'company').length },
              { label: 'Trader team seats', value: s.users.filter((u) => u.role === 'trader' && u.status !== 'removed').length },
              { label: 'Suspended', value: s.users.filter((u) => u.status === 'suspended').length },
              { label: 'Warned at least once', value: s.users.filter((u) => u.warnings > 0).length },
            ]}
          />
          <div className="pt-grid pt-grid--2" style={{ alignItems: 'start' }}>
            <Panel title="Sign-ups by month" flush>
              {loading ? <SkeletonRows rows={4} /> : <Table columns={signupCols} rows={signups} empty="No sign-ups yet" />}
            </Panel>
            <Panel title="Traders by subscription status" flush>
              <Table
                columns={[
                  { label: 'Status', render: (r) => <Badge tone={SUB_TONE[r.status]}>{subLabel(r.status)}</Badge> },
                  { key: 'sole', label: 'Sole traders', num: true },
                  { key: 'company', label: 'Companies', num: true },
                  { key: 'count', label: 'Total', num: true },
                ]}
                rows={traderStatus}
                empty="No traders"
              />
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
