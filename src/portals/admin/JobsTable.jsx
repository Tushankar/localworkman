// Compact admin jobs table, reused on the jobs, disputes, trader and customer detail screens.
import { Link, useNavigate } from 'react-router-dom';
import { useMarketplace } from '../../hooks/useMarketplace';
import { formatGBP } from '../../utils/formatters';
import { timeAgo } from '../../utils/time';
import { KlarnaBadge, PayoutBadge } from '../../portal/badges';
import { Badge, StageBadge } from '../../portal/ui';

export const jobValue = (j) => j.invoice?.amount ?? j.proposal?.total ?? null;

export const assigneeName = (users, job) => (job.assignedTo ? users.find((u) => u.id === job.assignedTo)?.name || 'Former member' : null);

export default function JobsTable({ jobs, show = { customer: true, trader: true, payout: true, assigned: true } }) {
  const navigate = useNavigate();
  const { rawState } = useMarketplace();
  return (
    <div className="pt-table-wrap">
      <table className="pt-table pt-table--stack">
        <thead>
          <tr>
            <th>Job</th>
            {show.customer && <th>Customer</th>}
            {show.trader && <th>Trader</th>}
            {show.assigned && <th>Assigned to</th>}
            <th>Stage</th>
            <th className="num">Value</th>
            <th>Klarna</th>
            {show.payout && <th>Payout</th>}
            <th className="num">Updated</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((j) => (
            <tr key={j.id} className="is-clickable" onClick={() => navigate(`/admin/jobs/${j.id}`)}>
              <td data-label="">
                <div className="pt-cell-title">
                  <Link to={`/admin/jobs/${j.id}`} onClick={(e) => e.stopPropagation()}>
                    {j.title}
                  </Link>
                  <span>
                    {j.id}, {j.postcode}
                  </span>
                </div>
              </td>
              {show.customer && <td data-label="Customer">{j.customer}</td>}
              {show.trader && <td data-label="Trader">{j.traderName}</td>}
              {show.assigned && <td data-label="Assigned to">{assigneeName(rawState.users, j) || <span className="pt-muted">Unassigned</span>}</td>}
              <td data-label="Stage">
                <span className="pt-row" style={{ gap: 'var(--space-2xs)' }}>
                  <StageBadge stage={j.stage} />
                  {j.dispute?.status === 'open' && <Badge tone="danger">Disputed</Badge>}
                </span>
              </td>
              <td data-label="Value" className="num">
                {jobValue(j) != null ? formatGBP(jobValue(j)) : <span className="pt-muted">None</span>}
              </td>
              <td data-label="Klarna">
                <KlarnaBadge job={j} />
              </td>
              {show.payout && (
                <td data-label="Payout">
                  <PayoutBadge status={j.klarna?.payoutStatus} />
                </td>
              )}
              <td data-label="Updated" className="num pt-muted">
                {timeAgo(j.updatedAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
