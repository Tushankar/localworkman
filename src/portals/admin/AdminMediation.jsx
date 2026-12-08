// Spec 4.7B.2: the admin queue of review mediation rooms. Each row opens the
// three-party room at /admin/mediation/:id.

import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Gavel } from 'lucide-react';
import { useMarketplace } from '../../hooks/useMarketplace';
import { downloadCSV } from '../../utils/exporters';
import { timeAgo } from '../../utils/time';
import { Badge, EmptyState, ErrorState, PageHead, Panel, SkeletonRows, Stars, Tabs, useLoad, useUrlState } from '../../portal/ui';
import { RoomStatusBadge, VERDICT_LABEL, VERDICT_TONE } from '../../portal/mediation/reviewStatus';
import { ExportButtons, Pager, usePaged } from './adminKit';
import '../../styles/v2-mediation.css';

const TABS = [
  { value: 'open', label: 'Open' },
  { value: 'awaiting_revision', label: 'Awaiting revision' },
  { value: 'closed', label: 'Closed' },
];

const EMPTY = {
  open: { title: 'No open mediation rooms', text: 'A room opens when a customer submits a review of 3 stars or fewer, or one with complaint wording.' },
  awaiting_revision: { title: 'No reviews awaiting revision', text: 'Rooms land here when a mediator allows the customer to revise their review.' },
  closed: { title: 'No closed rooms yet', text: 'Rooms close when a verdict is recorded or the customer posts a revised review.' },
};

export default function AdminMediation() {
  const navigate = useNavigate();
  const { rawState: s, can } = useMarketplace();
  const [tab, setTab] = useUrlState('tab', 'open');
  const loading = useLoad(`admin-mediation-${tab}`);

  const rows = useMemo(
    () =>
      (s.reviewDisputes || [])
        .map((d) => {
          const job = s.jobs.find((j) => j.id === d.jobId);
          return {
            d,
            job,
            customer: job?.customer || s.users.find((u) => u.id === d.customerId)?.name || d.customerId,
            provider: job?.traderName || s.traders.find((t) => t.id === d.providerId)?.name || d.providerId,
            mediator: d.mediatorId ? s.users.find((u) => u.id === d.mediatorId)?.name || 'Former staff' : null,
          };
        })
        .sort((a, b) => new Date(b.d.openedAt) - new Date(a.d.openedAt)),
    [s.reviewDisputes, s.jobs, s.users, s.traders]
  );
  const counts = TABS.reduce((acc, t) => ({ ...acc, [t.value]: rows.filter((r) => r.d.status === t.value).length }), {});
  const list = useMemo(() => rows.filter((r) => r.d.status === tab), [rows, tab]);
  const paged = usePaged(list, 20);

  if (!can('disputes', 'read')) {
    return (
      <>
        <PageHead title="Review mediation" />
        <div className="pt-panel">
          <ErrorState title="You do not have access to mediation" text="Mediation rooms are part of Disputes and mediation. Ask a Super Admin to add it to your role." />
        </div>
      </>
    );
  }

  return (
    <>
      <PageHead
        title="Review mediation"
        description="Reviews of 3 stars or fewer, or with complaint wording, are held before publication. Mediators decide impartially on the chat, the locked quote and the payment record."
        actions={
          <ExportButtons
            onCsv={() =>
              downloadCSV(
                rows,
                [
                  { label: 'Room', value: (r) => r.d.id },
                  { label: 'Job', value: (r) => r.d.jobId },
                  { label: 'Customer', value: (r) => r.customer },
                  { label: 'Provider', value: (r) => r.provider },
                  { label: 'Rating', value: (r) => r.job?.review?.rating ?? '' },
                  { label: 'AI hold reason', value: (r) => r.d.aiFlagReason },
                  { label: 'Mediator', value: (r) => r.mediator || '' },
                  { label: 'Opened', value: (r) => r.d.openedAt },
                  { label: 'Status', value: (r) => r.d.status },
                  { label: 'Verdict', value: (r) => (r.d.finalVerdict ? VERDICT_LABEL[r.d.finalVerdict] : '') },
                  { label: 'Verdict note', value: (r) => r.d.verdictNote || '' },
                ],
                'review-mediation.csv'
              )
            }
          />
        }
      />
      <Panel flush className="md-queue">
        <Tabs label="Mediation rooms" value={tab} onChange={setTab} tabs={TABS.map((t) => ({ ...t, count: counts[t.value] }))} />
        {loading ? (
          <SkeletonRows rows={4} />
        ) : list.length === 0 ? (
          <EmptyState icon={Gavel} title={EMPTY[tab]?.title || 'Nothing here'} text={EMPTY[tab]?.text} />
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack">
              <thead>
                <tr>
                  <th>Room</th>
                  <th>Job</th>
                  <th>Customer and provider</th>
                  <th>Rating</th>
                  <th>AI hold reason</th>
                  <th>Mediator</th>
                  <th className="num">Opened</th>
                  <th>Verdict</th>
                </tr>
              </thead>
              <tbody>
                {paged.rows.map(({ d, job, customer, provider, mediator }) => (
                  <tr key={d.id} className="is-clickable" onClick={() => navigate(`/admin/mediation/${d.id}`)}>
                    <td data-label="">
                      <div className="pt-cell-title">
                        <Link to={`/admin/mediation/${d.id}`} onClick={(e) => e.stopPropagation()}>
                          {d.id}
                        </Link>
                        <span>
                          <RoomStatusBadge status={d.status} />
                        </span>
                      </div>
                    </td>
                    <td data-label="Job">
                      <div className="pt-cell-title">
                        <strong>{job?.title || 'Job removed'}</strong>
                        <span>{d.jobId}</span>
                      </div>
                    </td>
                    <td data-label="Customer and provider">
                      <div className="pt-cell-title">
                        <strong>{customer}</strong>
                        <span>{provider}</span>
                      </div>
                    </td>
                    <td data-label="Rating">
                      {job?.review ? (
                        <span className="md-rating">
                          <Stars value={job.review.rating} size={12} />
                          <span className="pt-num">{job.review.rating}</span>
                          {job.review.revised && <span className="pt-muted pt-small">revised</span>}
                        </span>
                      ) : (
                        <span className="pt-muted">None</span>
                      )}
                    </td>
                    <td data-label="AI hold reason">
                      <span className="md-reason">{d.aiFlagReason}</span>
                    </td>
                    <td data-label="Mediator" className="md-nowrap">
                      {mediator || <span className="pt-muted">Unassigned</span>}
                    </td>
                    <td data-label="Opened" className="num pt-muted">
                      <time dateTime={d.openedAt}>{timeAgo(d.openedAt)}</time>
                    </td>
                    <td data-label="Verdict">
                      {d.finalVerdict ? <Badge tone={VERDICT_TONE[d.finalVerdict]}>{VERDICT_LABEL[d.finalVerdict]}</Badge> : <span className="pt-muted">Pending</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && <Pager {...paged} />}
      </Panel>
    </>
  );
}
