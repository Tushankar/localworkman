import { useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CalendarIcon, CardIcon, InboxIcon, UsersIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { hasTraderPermission } from '../../services/marketplaceService';
import { formatGBP } from '../../utils/formatters';
import { fmtDate, timeAgo } from '../../utils/time';
import { OPEN_STAGES } from '../../constants/defaultState';
import { PayoutBadge } from '../../portal/badges';
import { EmptyState, PageHead, Panel, SkeletonRows, StageBadge, useLoad } from '../../portal/ui';
import { useStickyColumns } from '../../portal/useStickyColumns';
import { isCompany } from '../../services/marketplaceService';
import { parseArrival, TraderStatusBanners, useTeam, useTraderJobs } from './common';

const isEmergency = (urgency) => /^emergency/i.test(urgency || '');

export default function TraderDashboard() {
  const { t } = useTranslation();
  const { myTrader, currentUser, canManageBusiness } = useMarketplace();
  const canLeads = hasTraderPermission(currentUser, 'leads');
  const canAssign = hasTraderPermission(currentUser, 'assign');
  const canTeam = hasTraderPermission(currentUser, 'team');
  const canStorefront = hasTraderPermission(currentUser, 'storefront');
  const jobs = useTraderJobs();
  const team = useTeam();
  const company = isCompany(myTrader);
  const loading = useLoad('trader-dashboard');
  // Two columns, no gaps: the shorter one holds still under the top bar while the taller one scrolls
  const gridRef = useRef(null);
  useStickyColumns(gridRef, `${loading}-${jobs.length}-${team.length}`, '.pt-app--side .pt-topbar');

  const data = useMemo(() => {
    const now = new Date();
    const by = (s) => jobs.filter((j) => j.stage === s);
    const paid = jobs.filter((j) => j.klarna?.status === 'PAID' && j.klarna.paidAt);
    const earned = paid
      .filter((j) => {
        const d = new Date(j.klarna.paidAt);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .reduce((s, j) => s + (j.invoice?.amount || 0), 0);
    const needsReply = jobs
      .filter((j) => j.stage === 'NEW INQUIRY' || (j.stage === 'IN NEGOTIATION' && j.proposal?.status !== 'SENT'))
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const upcoming = by('SCHEDULED')
      .map((j) => ({ j, when: parseArrival(j.proposal?.arrival) }))
      .sort((a, b) => (a.when?.getTime() ?? Infinity) - (b.when?.getTime() ?? Infinity));
    const payouts = paid.sort((a, b) => new Date(b.klarna.paidAt) - new Date(a.klarna.paidAt)).slice(0, 5);
    return {
      newCount: by('NEW INQUIRY').length,
      negCount: by('IN NEGOTIATION').length,
      schCount: by('SCHEDULED').length,
      earned,
      needsReply,
      upcoming,
      payouts,
      awaitingPay: by('WORK COMPLETED'),
      unassigned: jobs.filter((j) => !j.assignedTo && OPEN_STAGES.includes(j.stage) && j.stage !== 'WORK COMPLETED').length,
      openCount: jobs.filter((j) => OPEN_STAGES.includes(j.stage)).length,
    };
  }, [jobs]);

  const first = currentUser.name.split(' ')[0];

  const ledger = canManageBusiness
    ? [
        { label: t('trader.newLeads'), value: data.newCount },
        { label: t('trader.inNegotiation'), value: data.negCount },
        { label: t('trader.scheduled'), value: data.schCount },
        { label: t('trader.earnedMonth'), value: formatGBP(data.earned) },
        { label: t('trader.rating'), value: myTrader.reviews ? Number(myTrader.rating).toFixed(2) : 'None yet', sub: myTrader.reviews ? `${myTrader.reviews} reviews` : '' },
      ]
    : [
        { label: 'Open jobs assigned to you', value: data.openCount },
        { label: t('trader.inNegotiation'), value: data.negCount },
        { label: t('trader.scheduled'), value: data.schCount },
      ];

  return (
    <div className="tr-dash">
      <PageHead
        title={canManageBusiness ? myTrader.name : `Hello, ${first}`}
        description={canManageBusiness ? `Signed in as ${first}. Leads, bookings and payouts for your business.` : `Jobs assigned to you at ${myTrader.name}.`}
        actions={
          <>
            {canStorefront && (
              <Link to={`/trader-profile?id=${myTrader.id}`} className="lw-btn lw-btn-outline">
                {t('trader.viewPublic')}
              </Link>
            )}
            <Link to="/trader/leads" className="lw-btn lw-btn-primary">
              {canLeads ? t('trader.openPipeline') : t('nav.myJobs')}
            </Link>
          </>
        }
      />
      <TraderStatusBanners />

      {/* The figures as one quiet ledger line; the reply queue below is what the screen leads with */}
      <dl className="tr-ledger">
        {ledger.map((it) => (
          <div key={it.label}>
            <dt>{it.label}</dt>
            <dd>
              {it.value}
              {it.sub && <small>{it.sub}</small>}
            </dd>
          </div>
        ))}
      </dl>

      <div ref={gridRef} className={`pt-grid ${canManageBusiness ? 'pt-grid--main' : ''}`}>
        <div className="pt-stack">
          {/* Signature: the reply queue. Oldest first; how long each customer has waited starts the row. */}
          <Panel
            flush
            className="tr-queue"
            title={t('trader.needsReply')}
            description={canManageBusiness ? 'Customers who are waiting on a quote or an answer. Fast replies raise your match score.' : 'Your assigned customers who are waiting on a quote or an answer.'}
            actions={<Link to="/trader/leads?view=table&stage=NEW%20INQUIRY" className="pt-link">{t('action.viewAll')}</Link>}
          >
            {loading ? (
              <SkeletonRows rows={3} />
            ) : data.needsReply.length === 0 ? (
              <EmptyState icon={InboxIcon} title="Nobody is waiting on you" text={canManageBusiness ? 'New requests from customers in your postcodes land here first, with a notification.' : 'When a job is assigned to you and needs a reply, it shows here first.'} />
            ) : (
              <div className="pt-table-wrap">
                <table className="pt-table pt-table--stack">
                  <thead>
                    <tr>
                      <th scope="col">Waiting</th>
                      <th scope="col">Request</th>
                      <th scope="col">Customer</th>
                      <th scope="col">Stage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.needsReply.map((j) => (
                      <tr key={j.id}>
                        <td data-label="Waiting" className="tr-wait">
                          {timeAgo(j.updatedAt)}
                        </td>
                        <td data-label="">
                          <div className="pt-cell-title">
                            <Link to={`/trader/jobs/${j.id}`}>{j.title}</Link>
                            <span>
                              {j.id}, <span className={isEmergency(j.urgency) ? 'tr-urgent' : undefined}>{j.urgency}</span>
                            </span>
                          </div>
                        </td>
                        <td data-label="Customer" className="tr-customer">
                          <div className="pt-cell-title">
                            <span>{j.customer}</span>
                            <span>{j.postcode}</span>
                          </div>
                        </td>
                        <td data-label="Stage" className="tr-stage">
                          <StageBadge stage={j.stage} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          {/* The day sheet: when, where and what it is worth. The date is text, not a tile. */}
          <Panel flush title={t('trader.upcoming')} actions={<Link to="/trader/schedule" className="pt-link">{t('nav.schedule')}</Link>}>
            {loading ? (
              <SkeletonRows rows={2} />
            ) : data.upcoming.length === 0 ? (
              <EmptyState icon={CalendarIcon} title="No jobs booked yet" text="When a customer locks your proposal, the job and its arrival window appear here." />
            ) : (
              <ul className="tr-sheet">
                {data.upcoming.map(({ j, when }) => (
                  <li key={j.id}>
                    <span className="tr-sheet-when">
                      {when ? when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'TBC'}
                    </span>
                    <div className="pt-cell-title">
                      <Link to={`/trader/jobs/${j.id}`}>{j.title}</Link>
                      <span>
                        {j.proposal?.arrival}, {j.address} {j.postcode}
                      </span>
                    </div>
                    <span className="pt-strong pt-num">{formatGBP(j.proposal?.total)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {(canManageBusiness || canLeads || canTeam || canAssign) && (
          <div className="pt-stack">
            <Panel flush title={t('trader.recentPayouts')} description="Klarna settles invoices, then pays out to your bank.">
              {loading ? (
                <SkeletonRows rows={3} />
              ) : data.payouts.length === 0 ? (
                <EmptyState icon={CardIcon} title="No payouts yet" text="Paid invoices show here with their payout status." />
              ) : (
                <ul className="tr-list">
                  {data.payouts.map((j) => (
                    <li key={j.id}>
                      <div className="pt-cell-title">
                        <Link to={`/trader/jobs/${j.id}`}>{j.invoice?.number}</Link>
                        <span>
                          {j.customer}, paid {fmtDate(j.klarna.paidAt)}
                        </span>
                      </div>
                      <div className="tr-list-end">
                        <span className="pt-strong pt-num">{formatGBP(j.klarna.payoutAmount ?? j.invoice?.amount)}</span>
                        <PayoutBadge status={j.klarna.payoutStatus} empty={null} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            {!loading && data.awaitingPay.length > 0 && (
              <Panel flush title="Invoices awaiting payment">
                <ul className="tr-list">
                  {data.awaitingPay.map((j) => (
                    <li key={j.id}>
                      <div className="pt-cell-title">
                        <Link to={`/trader/jobs/${j.id}`}>{j.invoice?.number}</Link>
                        <span>
                          {j.customer}, due {fmtDate(j.invoice?.dueAt)}
                        </span>
                      </div>
                      <span className="pt-strong pt-num">{formatGBP(j.invoice?.amount)}</span>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
            {company && (canTeam || canAssign) && (
              <Panel
                flush
                className="tr-team"
                title={t('nav.team')}
                actions={canTeam && <Link to="/trader/team" className="pt-link">{t('trader.manageTeam')}</Link>}
              >
                {/* Label left, figure right; the assign link sits on the row it acts on, not in a footer band */}
                <dl className="tr-facts">
                  <div>
                    <dt>Members</dt>
                    <dd>{team.length}</dd>
                  </div>
                  <div>
                    <dt>Engineers</dt>
                    <dd>{team.filter((m) => m.teamRole === 'engineer').length}</dd>
                  </div>
                  <div>
                    <dt>
                      Unassigned open jobs
                      {canAssign && data.unassigned > 0 && (
                        <Link to="/trader/leads?view=table&who=unassigned" className="pt-link tr-facts-link">
                          <UsersIcon size={14} /> Assign jobs
                        </Link>
                      )}
                    </dt>
                    <dd>{data.unassigned}</dd>
                  </div>
                </dl>
              </Panel>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
