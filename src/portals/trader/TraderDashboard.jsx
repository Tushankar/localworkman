import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CalendarIcon, CardIcon, InboxIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { formatGBP } from '../../utils/formatters';
import { fmtDate, timeAgo } from '../../utils/time';
import { Badge, EmptyState, PageHead, Panel, SkeletonRows, StageBadge, StatRow, useLoad } from '../../portal/ui';
import { parseArrival, TraderStatusBanners, useTraderJobs } from './common';

const PAYOUT_TONE = { processing: 'warn', paid_out: 'ok', reversed: 'danger' };

export default function TraderDashboard() {
  const { t } = useTranslation();
  const { myTrader, currentUser } = useMarketplace();
  const jobs = useTraderJobs();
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
    };
  }, [jobs]);

  const first = currentUser.name.split(' ')[0];

  return (
    <>
      <PageHead
        title={myTrader.name}
        description={`Signed in as ${first}. Leads, bookings and payouts for your business.`}
        actions={
          <>
            <Link to={`/trader-profile?id=${myTrader.id}`} className="lw-btn lw-btn-outline">
              {t('trader.viewPublic')}
            </Link>
            <Link to="/trader/leads" className="lw-btn lw-btn-primary">
              {t('trader.openPipeline')}
            </Link>
          </>
        }
      />
      <TraderStatusBanners />
      <StatRow
        items={[
          { label: t('trader.newLeads'), value: data.newCount },
          { label: t('trader.inNegotiation'), value: data.negCount },
          { label: t('trader.scheduled'), value: data.schCount },
          { label: t('trader.earnedMonth'), value: formatGBP(data.earned) },
          { label: t('trader.rating'), value: myTrader.reviews ? Number(myTrader.rating).toFixed(2) : 'None yet', sub: myTrader.reviews ? `${myTrader.reviews} reviews` : '' },
        ]}
      />

      <div className="pt-grid pt-grid--main">
        <div className="pt-stack">
          <Panel
            flush
            title={t('trader.needsReply')}
            description="Customers who are waiting on a quote or an answer. Fast replies raise your match score."
            actions={<Link to="/trader/leads?view=table&stage=NEW%20INQUIRY" className="pt-link">{t('action.viewAll')}</Link>}
          >
            {loading ? (
              <SkeletonRows rows={3} />
            ) : data.needsReply.length === 0 ? (
              <EmptyState icon={InboxIcon} title="Nobody is waiting on you" text="New requests from customers in your postcodes land here first, with a notification." />
            ) : (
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
                        {j.customer}
                        <div className="pt-muted pt-small">{j.postcode}</div>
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
                      <span className="pt-strong pt-num">{formatGBP(j.invoice?.amount)}</span>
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
      </div>
    </>
  );
}
