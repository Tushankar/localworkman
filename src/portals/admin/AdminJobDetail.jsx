import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { DownloadIcon } from '../../components/Icons';
import { CLOSED_STAGES, JOB_STAGES, OPEN_STAGES } from '../../constants/defaultState';
import { useMarketplace } from '../../hooks/useMarketplace';
import { activeTeamMembers, TEAM_ROLES, teamRoleOf } from '../../services/marketplaceService';
import { ChatThread, Composer } from '../../portal/job/ChatThread';
import { downloadInvoicePDF, downloadJobDossierPDF } from '../../utils/exporters';
import { formatGBP, KLARNA_LABELS } from '../../utils/formatters';
import { fmtDateTime } from '../../utils/time';
import { KlarnaBadge, PayoutBadge } from '../../portal/badges';
import { Badge, Banner, ConfirmDialog, Field, Panel, StageProgress, Timeline } from '../../portal/ui';
import '../../styles/trader-room.css';
import { NotFound } from './adminKit';
import { ReviewStatusBadge } from '../../portal/mediation/reviewStatus';
import { assigneeName } from './JobsTable';

const ALL_STAGES = [...JOB_STAGES, ...CLOSED_STAGES.filter((x) => !JOB_STAGES.includes(x))];

export default function AdminJobDetail() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { rawState: s, setJobStage, markPayout, adminAssignJob, showToast } = useMarketplace();
  const [stageOpen, setStageOpen] = useState(false);
  const [stageDraft, setStageDraft] = useState('');
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignDraft, setAssignDraft] = useState('');

  const job = s.jobs.find((j) => j.id === id);
  if (!job) return <NotFound title="Job not found" backTo="/admin/jobs" backLabel={t('admin.jobs')} />;
  const trader = s.traders.find((tr) => tr.id === job.traderId);
  const isCo = trader?.accountType === 'company';
  const closed = CLOSED_STAGES.includes(job.stage);
  const activeMembers = isCo ? activeTeamMembers(s, trader.id) : [];
  const assignedUser = job.assignedTo ? s.users.find((u) => u.id === job.assignedTo) : null;
  const openByMember = (uid) => s.jobs.filter((j) => j.assignedTo === uid && OPEN_STAGES.includes(j.stage)).length;

  return (
    <>
      <header className="tr-room-head">
        <div className="tr-room-title">
          <nav className="pt-crumbs" aria-label="Breadcrumb">
            <Link to="/admin/jobs">{t('admin.jobs')}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{job.id}</span>
          </nav>
          <h1 title={job.title}>{job.title}</h1>
          <p>
            {job.category}, {job.postcode}. Requested {fmtDateTime(job.createdAt)}.
          </p>
        </div>
        <div className="tr-room-side">
          <StageProgress stage={job.stage} />
          <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => downloadJobDossierPDF(job)} title="Job dossier PDF">
            <DownloadIcon size={16} /> Dossier
          </button>
          {job.invoice && (
            <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => downloadInvoicePDF(job, trader, s.settings.vatRate)}>
              <DownloadIcon size={16} /> VAT invoice
            </button>
          )}
          <button
            type="button"
            className="lw-btn lw-btn-outline lw-btn-sm"
            onClick={() => {
              setStageDraft(job.stage);
              setStageOpen(true);
            }}
          >
            Override stage
          </button>
        </div>
      </header>

      {job.dispute?.status === 'open' && (
        <Banner tone="danger" title={`Dispute ${job.dispute.id} is open`} actions={<Link to="/admin/disputes" className="lw-btn lw-btn-outline lw-btn-sm">Go to disputes</Link>}>
          Raised by the {job.dispute.raisedBy}: {job.dispute.reason}
        </Banner>
      )}

      <div className="pt-room tr-room">
        <section className="pt-panel pt-chat" aria-label="Conversation">
          <div className="pt-panel-head tr-chat-head">
            <div className="tr-chat-who">
              <h2>
                {job.customer} and {job.traderName}
              </h2>
              <p>Replies post as Local Workman Support.</p>
            </div>
          </div>
          <ChatThread job={job} viewer="admin" />
          <Composer job={job} />
        </section>

        <div className="pt-stack tr-room-aside">
          <Panel
            title="Parties and terms"
            footer={
              isCo &&
              !closed && (
                <button
                  type="button"
                  className="lw-btn lw-btn-outline lw-btn-sm"
                  onClick={() => {
                    setAssignDraft(job.assignedTo || '');
                    setAssignOpen(true);
                  }}
                >
                  {job.assignedTo ? 'Reassign member' : 'Assign team member'}
                </button>
              )
            }
          >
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
              <dd>
                {assignedUser ? (
                  <span className="pt-row pt-row--tight">
                    <Link className="pt-link" to={`/admin/traders/${job.traderId}`}>
                      {assignedUser.name}
                    </Link>
                    {assignedUser.status !== 'removed' && (
                      <Badge tone={teamRoleOf(assignedUser) === 'owner' ? 'info' : teamRoleOf(assignedUser) === 'admin' ? 'sch' : 'neutral'}>
                        {TEAM_ROLES[teamRoleOf(assignedUser)]}
                      </Badge>
                    )}
                  </span>
                ) : job.assignedTo ? (
                  assigneeName(s.users, job)
                ) : isCo ? (
                  'Unassigned'
                ) : (
                  'Owner (sole trader)'
                )}
              </dd>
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
                <PayoutBadge status={job.klarna?.payoutStatus} />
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
            <Panel
              title="Verified review"
              actions={
                job.review.disputeId && (
                  <Link className="pt-link" to={`/admin/mediation/${job.review.disputeId}`}>
                    Mediation room {job.review.disputeId}
                  </Link>
                )
              }
            >
              <p className="pt-row" style={{ margin: 0, flexWrap: 'wrap' }}>
                <Badge tone="neutral">{job.review.rating} of 5</Badge>
                <ReviewStatusBadge review={job.review} />
                {job.review.revised && <span className="pt-muted pt-small">Revised after mediation</span>}
              </p>
              <p style={{ margin: 'var(--space-xs) 0 0' }}>{job.review.text}</p>
              {job.review.technician && <p className="pt-muted pt-small" style={{ margin: 'var(--space-2xs) 0 0' }}>Work by {job.review.technician}</p>}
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

      <ConfirmDialog
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        title="Assign team member"
        description={`Select which active seat at ${job.traderName} handles ${job.id}. Engineers see only jobs assigned to them; the change is written to the audit log.`}
        confirmLabel="Apply assignment"
        confirmDisabled={assignDraft === (job.assignedTo || '')}
        onConfirm={() => {
          const res = adminAssignJob(job.id, assignDraft || null);
          if (res.ok) {
            const m = activeMembers.find((u) => u.id === assignDraft);
            showToast(m ? `${job.id} assigned to ${m.name}` : `${job.id} moved to Unassigned`);
          }
          setAssignOpen(false);
        }}
      >
        <Field label="Assigned seat" htmlFor="admin-job-assign" help="Only active seats on this limited company account are eligible.">
          {(a) => (
            <select {...a} id="admin-job-assign" className="lw-select" value={assignDraft} onChange={(e) => setAssignDraft(e.target.value)}>
              <option value="">Unassigned (managers only)</option>
              {activeMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({TEAM_ROLES[teamRoleOf(m)]}, {openByMember(m.id)} open)
                </option>
              ))}
            </select>
          )}
        </Field>
      </ConfirmDialog>
    </>
  );
}
