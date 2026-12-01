import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { DownloadIcon } from '../../components/Icons';
import { CLOSED_STAGES, JOB_STAGES } from '../../constants/defaultState';
import { useMarketplace } from '../../hooks/useMarketplace';
import { ChatThread, Composer } from '../../portal/job/ChatThread';
import { downloadInvoicePDF, downloadJobDossierPDF } from '../../utils/exporters';
import { formatGBP, KLARNA_LABELS } from '../../utils/formatters';
import { fmtDateTime } from '../../utils/time';
import { Badge, Banner, Field, PageHead, Panel, StageProgress, Timeline } from '../../portal/ui';
import { ConfirmDialog, NotFound } from './adminKit';
import { assigneeName, KlarnaBadge, PayoutBadge } from './JobsTable';

const ALL_STAGES = [...JOB_STAGES, ...CLOSED_STAGES.filter((x) => !JOB_STAGES.includes(x))];

export default function AdminJobDetail() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { rawState: s, setJobStage, markPayout, showToast } = useMarketplace();
  const [stageOpen, setStageOpen] = useState(false);
  const [stageDraft, setStageDraft] = useState('');
  const [payoutOpen, setPayoutOpen] = useState(false);

  const job = s.jobs.find((j) => j.id === id);
  if (!job) return <NotFound title="Job not found" backTo="/admin/jobs" backLabel={t('admin.jobs')} />;
  const trader = s.traders.find((tr) => tr.id === job.traderId);

  return (
    <>
      <PageHead
        crumbs={[{ label: t('admin.jobs'), to: '/admin/jobs' }, { label: job.id }]}
        title={job.title}
        description={`${job.id}, ${job.category}, ${job.postcode}. Requested ${fmtDateTime(job.createdAt)}.`}
        actions={
          <>
            <button type="button" className="lw-btn lw-btn-outline" onClick={() => downloadJobDossierPDF(job)}>
              <DownloadIcon size={16} /> Job dossier PDF
            </button>
            {job.invoice && (
              <button type="button" className="lw-btn lw-btn-outline" onClick={() => downloadInvoicePDF(job, trader, s.settings.vatRate)}>
                <DownloadIcon size={16} /> VAT invoice
              </button>
            )}
            <button
              type="button"
              className="lw-btn lw-btn-outline"
              onClick={() => {
                setStageDraft(job.stage);
                setStageOpen(true);
              }}
            >
              Override stage
            </button>
          </>
        }
      />

      {job.dispute?.status === 'open' && (
        <Banner tone="danger" title={`Dispute ${job.dispute.id} is open`} actions={<Link to="/admin/disputes" className="lw-btn lw-btn-outline lw-btn-sm">Go to disputes</Link>}>
          Raised by the {job.dispute.raisedBy}: {job.dispute.reason}
        </Banner>
      )}

      <div className="pt-panel" style={{ padding: 'var(--space-md) var(--space-lg)', marginBottom: 'var(--space-md)' }}>
        <StageProgress stage={job.stage} />
      </div>

      <div className="pt-room">
        <section className="pt-panel pt-chat" aria-label="Conversation">
          <div className="pt-panel-head">
            <div>
              <h2>Conversation</h2>
              <p>
                {job.customer} and {job.traderName}. Read-only for admins; replies post as Local Workman Support.
              </p>
            </div>
          </div>
          <ChatThread job={job} viewer="admin" />
          <Composer job={job} />
        </section>

        <div className="pt-stack">
          <Panel title="Parties and terms">
            <dl className="pt-dl">
              <dt>Customer</dt>
              <dd>
                <Link className="pt-link" to={`/admin/customers/${job.customerId}`}>
                  {job.customer}
                </Link>
              </dd>
              <dt>Trader</dt>
              <dd>
                <Link className="pt-link" to={`/admin/traders/${job.traderId}`}>
                  {job.traderName}
                </Link>
              </dd>
              <dt>Assigned to</dt>
              <dd>{assigneeName(s.users, job) ? <Link className="pt-link" to={`/admin/traders/${job.traderId}`}>{assigneeName(s.users, job)}</Link> : 'Not assigned'}</dd>
              <dt>Address</dt>
              <dd>
                {job.address}, {job.postcode}
              </dd>
              <dt>Urgency</dt>
              <dd>{job.urgency}</dd>
              <dt>Arrival</dt>
              <dd>{job.proposal?.arrival || job.preferredWindow}</dd>
              <dt>Agreed total</dt>
              <dd className="pt-num">{job.proposal?.status === 'LOCKED' ? formatGBP(job.proposal.total) : 'Not locked'}</dd>
            </dl>
          </Panel>

          <Panel
            title="Klarna payment"
            footer={
              job.klarna?.payoutStatus === 'processing' && (
                <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setPayoutOpen(true)}>
                  {t('admin.releasePayout')}
                </button>
              )
            }
          >
            <dl className="pt-dl">
              <dt>Invoice</dt>
              <dd>{job.invoice ? `${job.invoice.number}, ${formatGBP(job.invoice.amount)}` : 'Not issued'}</dd>
              <dt>Status</dt>
              <dd>
                <KlarnaBadge job={job} />
              </dd>
              <dt>Option</dt>
              <dd>{job.klarna?.status === 'PAID' || job.klarna?.status === 'REFUNDED' ? KLARNA_LABELS[job.klarna.option] : 'Chosen at checkout'}</dd>
              <dt>Reference</dt>
              <dd>{job.klarna?.ref || 'None'}</dd>
              <dt>Paid</dt>
              <dd>{job.klarna?.paidAt ? fmtDateTime(job.klarna.paidAt) : 'Not yet'}</dd>
              <dt>Payout</dt>
              <dd>
                <PayoutBadge job={job} />
              </dd>
            </dl>
          </Panel>

          <Panel title="Quote history" flush>
            {(job.quoteHistory || []).length === 0 ? (
              <p className="pt-muted" style={{ margin: 0, padding: 'var(--space-md) var(--space-lg)' }}>
                No quote sent yet.
              </p>
            ) : (
              <div className="pt-table-wrap">
                <table className="pt-table">
                  <thead>
                    <tr>
                      <th>Event</th>
                      <th className="num">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {job.quoteHistory.map((q, i) => (
                      <tr key={i}>
                        <td>
                          <div className="pt-cell-title">
                            <strong>
                              v{q.version} {q.type.replace('-', ' ')}
                            </strong>
                            <span>
                              by {q.by}, {fmtDateTime(q.at)}
                            </span>
                          </div>
                        </td>
                        <td className="num">{formatGBP(q.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel title="Timeline">
            <Timeline items={(job.timeline || []).map((e) => ({ text: e.text.replace(/ — /g, ', '), at: e.at, when: fmtDateTime(e.at) }))} />
          </Panel>
          {job.review && (
            <Panel title="Verified review">
              <p style={{ margin: 0 }}>
                <Badge tone="ok">{job.review.rating} of 5</Badge>
              </p>
              <p style={{ margin: 'var(--space-xs) 0 0' }}>{job.review.text}</p>
            </Panel>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={stageOpen}
        onClose={() => setStageOpen(false)}
        title="Override job stage"
        description="Use only to correct a stuck job. Both parties keep the full history, and the change is written to the audit log."
        confirmLabel="Apply stage"
        confirmDisabled={stageDraft === job.stage}
        onConfirm={() => {
          const res = setJobStage(job.id, stageDraft);
          if (res.ok) showToast(`${job.id} moved to ${t(`stage.${stageDraft}`)}`);
          setStageOpen(false);
        }}
      >
        <Field label="Stage" htmlFor="stage-override" help={`Currently ${t(`stage.${job.stage}`)}`}>
          {(a) => (
            <select {...a} className="lw-select" value={stageDraft} onChange={(e) => setStageDraft(e.target.value)}>
              {ALL_STAGES.map((st) => (
                <option key={st} value={st}>
                  {t(`stage.${st}`)}
                </option>
              ))}
            </select>
          )}
        </Field>
      </ConfirmDialog>

      <ConfirmDialog
        open={payoutOpen}
        onClose={() => setPayoutOpen(false)}
        title={`Release ${formatGBP(job.invoice?.amount)} to ${job.traderName}?`}
        description="Klarna has settled this invoice. Releasing sends the payout to the trader's bank and notifies them."
        confirmLabel={t('admin.releasePayout')}
        onConfirm={() => {
          const res = markPayout(job.id);
          if (res.ok) showToast(`Payout released for ${job.invoice?.number}`);
          setPayoutOpen(false);
        }}
      />
    </>
  );
}
