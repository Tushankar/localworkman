import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CalendarIcon, CardIcon, InboxIcon, UsersIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { hasTraderPermission } from '../../services/marketplaceService';
import { formatGBP } from '../../utils/formatters';
import { fmtDate, timeAgo } from '../../utils/time';
import { Badge, EmptyState, PageHead, Panel, SkeletonRows, StageBadge, StatRow, useLoad } from '../../portal/ui';
import { isCompany, parseArrival, TraderStatusBanners, useTeam, useTraderJobs } from './common';

const PAYOUT_TONE = { processing: 'warn', paid_out: 'ok', reversed: 'danger' };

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
      unassigned: jobs.filter((j) => !j.assignedTo && ['NEW INQUIRY', 'IN NEGOTIATION', 'SCHEDULED'].includes(j.stage)).length,
      openCount: jobs.filter((j) => ['NEW INQUIRY', 'IN NEGOTIATION', 'SCHEDULED', 'WORK COMPLETED'].includes(j.stage)).length,
    };
  }, [jobs]);

  const first = currentUser.name.split(' ')[0];

  return (
    <>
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
      <StatRow
        items={
          canManageBusiness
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
              ]
        }
      />

      <div className={`pt-grid ${canManageBusiness ? 'pt-grid--main' : ''}`}>
        <div className="pt-stack">
          <Panel
            flush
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
                      <th scope="col">Request</th>
                      <th scope="col">Customer</th>
                      <th scope="col">Stage</th>
                      <th scope="col" className="num">Waiting</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.needsReply.map((j) => (
                      <tr key={j.id}>
                        <td data-label="">
                          <div className="pt-cell-title">
                            <Link to={`/trader/jobs/${j.id}`}>{j.title}</Link>
                            <span>
                              {j.id}, {j.urgency}
                            </span>
                          </div>
                        </td>
                        <td data-label="Customer">
                          <div className="pt-cell-title">
                            <span>{j.customer}</span>
                            <span>{j.postcode}</span>
                          </div>
                        </td>
                        <td data-label="Stage">
                          <StageBadge stage={j.stage} />
                        </td>
                        <td data-label="Waiting" className="num">
                          {timeAgo(j.updatedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel flush title={t('trader.upcoming')} actions={<Link to="/trader/schedule" className="pt-link">{t('nav.schedule')}</Link>}>
            {loading ? (
              <SkeletonRows rows={2} />
            ) : data.upcoming.length === 0 ? (
              <EmptyState icon={CalendarIcon} title="No jobs booked yet" text="When a customer locks your proposal, the job and its arrival window appear here." />
            ) : (
              <ul className="tr-list">
                {data.upcoming.map(({ j, when }) => (
                  <li key={j.id}>
                    <div className="tr-date" aria-hidden="true">
                      {when ? (
                        <>
                          <b>{when.getDate()}</b>
                          <span>{when.toLocaleDateString('en-GB', { month: 'short' })}</span>
                        </>
                      ) : (
                        <span>TBC</span>
                      )}
                    </div>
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
          {company && (canTeam || canAssign) && (
            <Panel
              title={t('nav.team')}
              actions={canTeam && <Link to="/trader/team" className="pt-link">{t('trader.manageTeam')}</Link>}
              footer={
                canAssign &&
                data.unassigned > 0 && (
                  <Link to="/trader/leads?view=table&who=unassigned" className="lw-btn lw-btn-outline lw-btn-sm">
                    <UsersIcon size={14} /> Assign jobs
                  </Link>
                )
              }
            >
              <dl className="pt-dl">
                <dt>Members</dt>
                <dd className="pt-num">{team.length}</dd>
                <dt>Engineers</dt>
                <dd className="pt-num">{team.filter((m) => m.teamRole === 'engineer').length}</dd>
                <dt>Unassigned open jobs</dt>
                <dd className="pt-num">{data.unassigned}</dd>
              </dl>
            </Panel>
          )}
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
                      <Badge tone={PAYOUT_TONE[j.klarna.payoutStatus] || 'neutral'}>{t(`trader.payout.${j.klarna.payoutStatus}`, j.klarna.payoutStatus || '')}</Badge>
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
        </div>
        )}
      </div>
    </>
  );
}