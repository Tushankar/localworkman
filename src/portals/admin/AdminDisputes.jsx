import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CheckIcon, ScaleIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { downloadCSV } from '../../utils/exporters';
import { formatGBP } from '../../utils/formatters';
import { fmtDate, timeAgo } from '../../utils/time';
import { Badge, Banner, Dialog, EmptyState, Field, PageHead, Panel, SkeletonRows, Tabs, useLoad, useUrlState } from '../../portal/ui';
import { ExportButtons } from './adminKit';
import { jobValue, KlarnaBadge } from './JobsTable';

export default function AdminDisputes() {
  const { t } = useTranslation();
  const { rawState: s, resolveDispute, showToast } = useMarketplace();
  const [tab, setTab] = useUrlState('tab', 'open');
  const [target, setTarget] = useState(null);
  const [note, setNote] = useState('');
  const [refund, setRefund] = useState(false);
  const [error, setError] = useState('');
  const loading = useLoad(`admin-disputes-${tab}`);

  const all = useMemo(() => s.jobs.filter((j) => j.dispute), [s.jobs]);
  const list = all.filter((j) => (tab === 'open' ? j.dispute.status === 'open' : j.dispute.status !== 'open'));

  const close = () => {
    setTarget(null);
    setNote('');
    setRefund(false);
    setError('');
  };

  const submit = () => {
    if (note.trim().length < 10) {
      setError('Write the outcome both parties will read, at least 10 characters.');
      document.getElementById('dsp-note')?.focus();
      return;
    }
    const res = resolveDispute.silent(target.id, { resolution: note, refund });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    showToast(`${target.dispute.id} resolved${refund ? ' with a full refund' : ''}`);
    close();
  };

  return (
    <>
      <PageHead
        title={t('admin.disputes')}
        description="Disagreements on booked jobs. Both parties are told the outcome in the job conversation."
        actions={
          <ExportButtons
            onCsv={() =>
              downloadCSV(
                all,
                [
                  { label: 'Dispute', value: (j) => j.dispute.id },
                  { key: 'id', label: 'Job' },
                  { key: 'customer', label: 'Customer' },
                  { key: 'traderName', label: 'Trader' },
                  { label: 'Amount', value: (j) => jobValue(j) ?? '' },
                  { label: 'Raised by', value: (j) => j.dispute.raisedBy },
                  { label: 'Raised at', value: (j) => j.dispute.at },
                  { label: 'Reason', value: (j) => j.dispute.reason },
                  { label: 'Status', value: (j) => j.dispute.status },
                  { label: 'Resolution', value: (j) => j.dispute.resolution },
                  { label: 'Refunded', value: (j) => (j.dispute.refund ? 'yes' : 'no') },
                ],
                'disputes.csv'
              )
            }
          />
        }
      />
      <Panel flush>
        <div style={{ padding: '0 var(--space-lg)' }}>
          <Tabs
            label="Disputes"
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'open', label: t('admin.open'), count: all.filter((j) => j.dispute.status === 'open').length },
              { value: 'done', label: t('admin.resolved'), count: all.filter((j) => j.dispute.status !== 'open').length },
            ]}
          />
        </div>
        {loading ? (
          <SkeletonRows rows={3} />
        ) : list.length === 0 ? (
          <EmptyState icon={tab === 'open' ? CheckIcon : ScaleIcon} title={tab === 'open' ? 'No open disputes' : 'No resolved disputes yet'} text="Customers and traders can open a dispute once a job is booked." />
        ) : (
          <ul className="ad-flags">
            {list.map((j) => (
              <li key={j.id} className="ad-flag">
                <div className="ad-flag-head">
                  <span className="pt-strong">{j.dispute.id}</span>
                  <Link className="pt-link" to={`/admin/jobs/${j.id}`}>
                    {j.id}, {j.title}
                  </Link>
                  <span className="pt-spacer" />
                  <time className="pt-muted pt-small" dateTime={j.dispute.at}>
                    {timeAgo(j.dispute.at)}
                  </time>
                </div>
                <blockquote className="ad-snippet">{j.dispute.reason}</blockquote>
                <div className="ad-flag-meta">
                  <span>
                    Raised by the <b>{j.dispute.raisedBy}</b>
                  </span>
                  <span>
                    {j.customer} and {j.traderName}
                  </span>
                  <span className="pt-num">{jobValue(j) != null ? formatGBP(jobValue(j)) : 'No value'}</span>
                  <KlarnaBadge job={j} />
                </div>
                {j.dispute.status === 'open' ? (
                  <div className="pt-row" style={{ justifyContent: 'flex-end' }}>
                    <Link to={`/admin/jobs/${j.id}`} className="lw-btn lw-btn-outline lw-btn-sm">
                      Read conversation
                    </Link>
                    <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setTarget(j)}>
                      {t('admin.resolve')}
                    </button>
                  </div>
                ) : (
                  <div className="ad-resolution">
                    <Badge tone={j.dispute.refund ? 'danger' : 'ok'}>{j.dispute.refund ? 'Refunded' : 'Resolved'}</Badge>
                    <span>{j.dispute.resolution}</span>
                    {j.dispute.resolvedAt && <span className="pt-muted pt-small">{fmtDate(j.dispute.resolvedAt)}</span>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Dialog
        open={!!target}
        onClose={close}
        title={target ? `Resolve ${target.dispute.id}` : ''}
        description={target ? `${target.title}, ${target.customer} and ${target.traderName}` : ''}
        footer={
          <>
            <button type="button" className="lw-btn lw-btn-outline" onClick={close}>
              {t('action.cancel')}
            </button>
            <button type="button" className={`lw-btn ${refund ? 'pt-btn-danger' : 'lw-btn-primary'}`} onClick={submit}>
              {refund ? 'Resolve and refund' : t('admin.resolve')}
            </button>
          </>
        }
      >
        {target && (
          <div className="pt-form">
            <blockquote className="ad-snippet" style={{ margin: 0 }}>
              {target.dispute.reason}
            </blockquote>
            <Field label="Resolution note" error={error} help="Posted in the job conversation for both parties." htmlFor="dsp-note">
              {(a) => <textarea {...a} className="lw-textarea" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Trader to swap the fan for the quoted quiet model by Friday." />}
            </Field>
            <label className="pt-check">
              <input type="checkbox" checked={refund} disabled={target.klarna?.status !== 'PAID'} onChange={(e) => setRefund(e.target.checked)} />
              <span>Issue a full Klarna refund of {formatGBP(jobValue(target))}</span>
            </label>
            {target.klarna?.status !== 'PAID' && <p className="pt-muted pt-small" style={{ margin: 0 }}>Refunds are available once the invoice has been paid.</p>}
            {refund && (
              <Banner tone="warn" title="The trader payout will be reversed">
                Klarna returns the full amount to the customer.
              </Banner>
            )}
          </div>
        )}
      </Dialog>
    </>
  );
}
