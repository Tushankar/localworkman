import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CalendarIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { isCompany } from '../../services/marketplaceService';
import { formatGBP } from '../../utils/formatters';
import { fmtDate } from '../../utils/time';
import { EmptyState, PageHead, Panel, SkeletonRows, StageBadge, useLoad } from '../../portal/ui';
import { parseArrival, useTeam, useTraderJobs } from './common';

const GROUPS = ['today', 'thisWeek', 'later', 'toConfirm'];

export default function TraderSchedule() {
  const { t } = useTranslation();
  const { myTrader } = useMarketplace();
  const jobs = useTraderJobs();
  const team = useTeam();
  const showWho = isCompany(myTrader);
  const loading = useLoad('trader-schedule');

  const { groups, done } = useMemo(() => {
    const now = new Date();
    const startToday = new Date(now);
    startToday.setHours(0, 0, 0, 0);
    const endToday = new Date(startToday);
    endToday.setDate(endToday.getDate() + 1);
    const endWeek = new Date(startToday);
    endWeek.setDate(endWeek.getDate() + 7);
    const g = { today: [], thisWeek: [], later: [], toConfirm: [] };
    jobs
      .filter((j) => j.stage === 'SCHEDULED')
      .forEach((j) => {
        const when = parseArrival(j.proposal?.arrival, now);
        const item = { j, when };
        if (!when) g.toConfirm.push(item);
        else if (when < endToday) g.today.push(item);
        else if (when < endWeek) g.thisWeek.push(item);
        else g.later.push(item);
      });
    Object.values(g).forEach((list) => list.sort((a, b) => (a.when?.getTime() ?? 0) - (b.when?.getTime() ?? 0)));
    const recent = jobs.filter((j) => ['WORK COMPLETED', 'PAID & CLOSED'].includes(j.stage)).slice(0, 6);
    return { groups: g, done: recent };
  }, [jobs]);

  const total = GROUPS.reduce((n, k) => n + groups[k].length, 0);
  const nameOf = (id) => team.find((m) => m.id === id)?.name;
  const whoOf = (j) => (j.assignedTo ? nameOf(j.assignedTo) || 'Former member' : 'Unassigned');

  const booked = loading ? (
    <section className="pt-panel" aria-label="Booked jobs">
      <SkeletonRows rows={4} />
    </section>
  ) : total === 0 ? (
    <section className="pt-panel" aria-label="Booked jobs">
      <EmptyState
        icon={CalendarIcon}
        title="Nothing booked yet"
        text="When a customer accepts your proposal, the job lands here with its arrival window and address."
        action={
          <Link to="/trader/leads" className="lw-btn lw-btn-outline lw-btn-sm">
            {t('nav.leads')}
          </Link>
        }
      />
    </section>
  ) : (
    <section className="pt-panel" aria-label="Booked jobs">
      {GROUPS.filter((k) => groups[k].length).map((k) => (
        <div key={k}>
          <div className="tu-group-head">
            <h2>{t(`trader.${k}`)}</h2>
            <span className="tu-small tu-faint tu-num">{groups[k].length === 1 ? '1 job' : `${groups[k].length} jobs`}</span>
          </div>
          <ul className="tu-list" style={{ borderBottom: '1px solid var(--color-rule)' }}>
            {groups[k].map(({ j, when }) => (
              <li key={j.id} style={{ alignItems: 'center' }}>
                <div className="tu-row" style={{ gap: 12, flex: 1 }}>
                  <span className="tu-date" aria-hidden="true">
                    <b>{when ? when.getDate() : 'TBC'}</b>
                    {when && <span>{when.toLocaleDateString('en-GB', { month: 'short' })}</span>}
                  </span>
                  <div className="pt-cell-title tu-grow">
                    <Link to={`/trader/jobs/${j.id}`}>{j.title}</Link>
                    <span>
                      {j.proposal?.arrival}. {j.customer}, {[j.address, j.postcode].filter(Boolean).join(', ')}
                    </span>
                  </div>
                </div>
                {showWho && (
                  <span className="pt-hide-sm tu-small tu-muted tu-nowrap" style={{ width: 120, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {whoOf(j)}
                  </span>
                )}
                <span className="tu-strong tu-num tu-nowrap" style={{ width: 80, textAlign: 'end' }}>
                  {formatGBP(j.proposal?.total)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );

  return (
    <div className="tp">
      <PageHead title={t('nav.schedule')} description="Booked work, soonest first." />

      {!loading && done.length === 0 ? (
        booked
      ) : (
        <div className="tu-main">
          {booked}
          <aside className="tu-stack tu-sticky">
            <Panel flush title={t('trader.recentlyCompleted')}>
              {loading ? (
                <SkeletonRows rows={3} />
              ) : (
                <div className="pt-table-wrap">
                  <table className="pt-table">
                    <thead>
                      <tr>
                        <th scope="col">Job</th>
                        <th scope="col">Stage</th>
                        <th scope="col" className="num">
                          Amount
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {done.map((j) => (
                        <tr key={j.id}>
                          <td>
                            <div className="pt-cell-title">
                              <Link to={`/trader/jobs/${j.id}`}>{j.title}</Link>
                              <span>{j.invoice ? `Invoiced ${fmtDate(j.invoice.issuedAt)}` : j.customer}</span>
                            </div>
                          </td>
                          <td>
                            <StageBadge stage={j.stage} />
                          </td>
                          <td className="num tu-num tu-strong">{formatGBP(j.invoice?.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </aside>
        </div>
      )}
    </div>
  );
}
