import { useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CalendarIcon, CardIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { hasTraderPermission, isCompany } from '../../services/marketplaceService';
import { formatGBP } from '../../utils/formatters';
import { fmtDate, timeAgo } from '../../utils/time';
import { OPEN_STAGES } from '../../constants/defaultState';
import { PayoutBadge } from '../../portal/badges';
import { EmptyState, PageHead, Panel, SkeletonRows, StageBadge, useLoad } from '../../portal/ui';
import { useStickyColumns } from '../../portal/useStickyColumns';
import { parseArrival, TraderStatusBanners, useTeam, useTraderJobs } from './common';

const isEmergency = (urgency) => /^emergency/i.test(urgency || '');
const isUrgentToday = (urgency) => /^urgent/i.test(urgency || '');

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
  const monthName = new Date().toLocaleDateString('en-GB', { month: 'long' });

  const facts = canManageBusiness
    ? [
        { label: t('trader.newLeads'), value: data.newCount },
        { label: t('trader.inNegotiation'), value: data.negCount },
        { label: t('trader.scheduled'), value: data.schCount },
        { label: 'Earned', value: formatGBP(data.earned) },
        {
          label: t('trader.rating'),
          value: myTrader.reviews ? Number(myTrader.rating).toFixed(2) : 'None yet',
          sub: myTrader.reviews ? `from ${myTrader.reviews} reviews` : '',
        },
      ]
    : [
        { label: 'Open jobs assigned to you', value: data.openCount },
        { label: t('trader.inNegotiation'), value: data.negCount },
        { label: t('trader.scheduled'), value: data.schCount },
      ];

  return (
    <div className="tp">
      <PageHead
        title={canManageBusiness ? myTrader.name : `Hello, ${first}`}
        description={canManageBusiness ? 'Leads, bookings and payouts for your business.' : `Jobs assigned to you at ${myTrader.name}.`}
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

      <div ref={gridRef} className="tu-main">
        <div className="tu-stack">
          {/* Signature: the reply queue. Oldest first; how long each customer has waited starts the row. */}
          <Panel
            flush
            title={
              <span className="tu-row">
                {t('trader.needsReply')}
                {!loading && data.needsReply.length > 0 && <span className="pt-badge">{data.needsReply.length}</span>}
              </span>
            }
            actions={
              <Link to="/trader/leads?view=table&stage=NEW%20INQUIRY" className="tu-link tu-small">
                View all leads
              </Link>
            }
          >
            {loading ? (
              <SkeletonRows rows={3} />
            ) : data.needsReply.length === 0 ? (
              <EmptyState
                title="Nobody is waiting on you"
                text={canManageBusiness ? 'New requests from customers in your postcodes land here first, with a notification.' : 'When a job is assigned to you and needs a reply, it shows here first.'}
              />
            ) : (
              <div className="pt-table-wrap">
                <table className="pt-table pt-table--stack">
                  <thead>
                    <tr>
                      <th scope="col">Waiting</th>
                      <th scope="col">Request</th>
                      <th scope="col">Customer</th>
                      <th scope="col">Stage</th>
                      <th scope="col" className="num">
                        <span className="visually-hidden">Action</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.needsReply.map((j) => (
                      <tr key={j.id}>
                        <td data-label="Waiting" className="tu-nowrap tu-num tu-strong">
                          {timeAgo(j.updatedAt)}
                        </td>
                        <td data-label="">
                          <div className="pt-cell-title">
                            <Link to={`/trader/jobs/${j.id}`}>{j.title}</Link>
                            <span className="tu-row" style={{ flexWrap: 'wrap', gap: 6 }}>
                              <span>{j.id}</span>
                              {j.urgency && (
                                <span className={`pt-badge${isEmergency(j.urgency) ? ' pt-badge--danger' : isUrgentToday(j.urgency) ? ' pt-badge--warn' : ''}`}>{j.urgency}</span>
                              )}
                              {j.proposal?.status === 'COUNTERED' && <span className="pt-badge pt-badge--warn">Counter-offer to answer</span>}
                            </span>
                          </div>
                        </td>
                        <td data-label="Customer">
                          <div className="pt-cell-title">
                            <span className="tu-strong" style={{ fontWeight: 400, fontSize: 14 }}>
                              {j.customer}
                            </span>
                            <span>{j.postcode}</span>
                          </div>
                        </td>
                        <td data-label="Stage">
                          <StageBadge stage={j.stage} />
                        </td>
                        <td className="num">
                          <Link to={`/trader/jobs/${j.id}`} className="lw-btn lw-btn-outline lw-btn-sm">
                            Reply<span className="visually-hidden"> to {j.customer}</span>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel
            flush
            title={t('trader.upcoming')}
            actions={
              <Link to="/trader/schedule" className="tu-link tu-small">
                Open schedule
              </Link>
            }
          >
            {loading ? (
              <SkeletonRows rows={2} />
            ) : data.upcoming.length === 0 ? (
              <EmptyState icon={CalendarIcon} title="No jobs booked yet" text="When a customer locks your proposal, the job and its arrival window appear here." />
            ) : (
              <ul className="tu-list">
                {data.upcoming.map(({ j, when }) => (
                  <li key={j.id}>
                    <div className="tu-row" style={{ gap: 12, alignItems: 'flex-start', flex: 1 }}>
                      <span className="tu-date" aria-hidden="true">
                        <b>{when ? when.getDate() : 'TBC'}</b>
                        {when && <span>{when.toLocaleDateString('en-GB', { month: 'short' })}</span>}
                      </span>
                      <div className="pt-cell-title tu-grow">
                        <Link to={`/trader/jobs/${j.id}`}>{j.title}</Link>
                        <span>
                          {j.proposal?.arrival}, {j.address} {j.postcode}
                        </span>
                      </div>
                    </div>
                    <span className="tu-strong tu-num tu-nowrap">{formatGBP(j.proposal?.total)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <aside className="tu-stack">
          <Panel title={canManageBusiness ? 'This month' : 'Your jobs'} actions={canManageBusiness && <span className="tu-small tu-faint">{monthName}</span>}>
            <dl className="tu-dl tu-dl--ledger">
              {facts.map((f) => (
                <div key={f.label} style={{ display: 'contents' }}>
                  <dt>{f.label}</dt>
                  <dd>
                    {f.value}
                    {f.sub && (
                      <span className="tu-faint" style={{ fontWeight: 400 }}>
                        {' '}
                        {f.sub}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </Panel>

          {(canManageBusiness || canLeads) && (
            <Panel flush title={t('trader.recentPayouts')} actions={canManageBusiness && hasTraderPermission(currentUser, 'billing') && <Link to="/trader/billing" className="tu-link tu-small">All</Link>}>
              {loading ? (
                <SkeletonRows rows={3} />
              ) : data.payouts.length === 0 ? (
                <EmptyState icon={CardIcon} title="No payouts yet" text="Paid invoices show here with their payout status." />
              ) : (
                <ul className="tu-list">
                  {data.payouts.map((j) => (
                    <li key={j.id}>
                      <div className="pt-cell-title tu-grow">
                        <Link to={`/trader/jobs/${j.id}`}>{j.customer}</Link>
                        <span>
                          {j.invoice?.number}, paid {fmtDate(j.klarna.paidAt)}
                        </span>
                      </div>
                      <div className="tu-list-end">
                        <span className="tu-strong tu-num">{formatGBP(j.klarna.payoutAmount ?? j.invoice?.amount)}</span>
                        <PayoutBadge status={j.klarna.payoutStatus} empty={null} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          )}

          {!loading && data.awaitingPay.length > 0 && (
            <Panel flush title="Invoices awaiting payment">
              <ul className="tu-list">
                {data.awaitingPay.map((j) => (
                  <li key={j.id}>
                    <div className="pt-cell-title tu-grow">
                      <Link to={`/trader/jobs/${j.id}`}>{j.customer}</Link>
                      <span>
                        {j.invoice?.number}, due {fmtDate(j.invoice?.dueAt)}
                      </span>
                    </div>
                    <span className="tu-strong tu-num">{formatGBP(j.invoice?.amount)}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {company && (canTeam || canAssign) && (
            <Panel
              title={t('nav.team')}
              actions={
                canAssign && data.unassigned > 0 ? (
                  <Link to="/trader/leads?view=table&who=unassigned" className="tu-link tu-small">
                    Assign jobs
                  </Link>
                ) : (
                  canTeam && (
                    <Link to="/trader/team" className="tu-link tu-small">
                      {t('trader.manageTeam')}
                    </Link>
                  )
                )
              }
            >
              <dl className="tu-dl tu-dl--ledger">
                <dt>Members</dt>
                <dd>{team.length}</dd>
                <dt>Engineers</dt>
                <dd>{team.filter((m) => m.teamRole === 'engineer').length}</dd>
                <dt>Unassigned open jobs</dt>
                <dd>{data.unassigned}</dd>
              </dl>
            </Panel>
          )}
        </aside>
      </div>
    </div>
  );
}
