import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CalendarIcon } from '../../components/Icons';
import { formatGBP } from '../../utils/formatters';
import { fmtDate } from '../../utils/time';
import { EmptyState, PageHead, Panel, SkeletonRows, StageBadge, useLoad } from '../../portal/ui';
import { parseArrival, useTraderJobs } from './common';

const GROUPS = ['today', 'thisWeek', 'later', 'toConfirm'];

export default function TraderSchedule() {
  const { t } = useTranslation();
  const jobs = useTraderJobs();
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

  return (
    <>
      <PageHead title={t('nav.schedule')} description="Booked jobs by arrival. Times come from the proposal each customer locked." />
      {loading ? (
        <Panel flush>
          <SkeletonRows rows={4} />
        </Panel>
      ) : total === 0 ? (
        <Panel>
          <EmptyState
            icon={CalendarIcon}
            title="Nothing booked yet"
            text="When a customer accepts your proposal, the job lands here with its arrival window and address."
            action={
              <Link to="/trader/leads" className="lw-btn lw-btn-outline">
                {t('nav.leads')}
              </Link>
            }
          />
        </Panel>
      ) : (
        GROUPS.filter((k) => groups[k].length).map((k) => (
          <Panel key={k} flush title={`${t(`trader.${k}`)}`} description={k === 'toConfirm' ? 'The arrival text could not be read as a date. Confirm it with the customer in the chat.' : undefined}>
            <ul className="tr-list">
              {groups[k].map(({ j, when }) => (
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
                      {j.proposal?.arrival}. {j.customer}, {j.address} {j.postcode}
                    </span>
                  </div>
                  <span className="pt-strong pt-num">{formatGBP(j.proposal?.total)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        ))
      )}
      {!loading && done.length > 0 && (
        <Panel flush title={t('trader.recentlyCompleted')}>
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack">
              <thead>
                <tr>
                  <th scope="col">Job</th>
                  <th scope="col">Stage</th>
                  <th scope="col">Invoiced</th>
                  <th scope="col" className="num">Amount</th>
                </tr>
              </thead>
              <tbody>
                {done.map((j) => (
                  <tr key={j.id}>
                    <td data-label="">
                      <div className="pt-cell-title">
                        <Link to={`/trader/jobs/${j.id}`}>{j.title}</Link>
                        <span>{j.customer}</span>
                      </div>
                    </td>
                    <td data-label="Stage">
                      <StageBadge stage={j.stage} />
                    </td>
                    <td data-label="Invoiced">{j.invoice ? fmtDate(j.invoice.issuedAt) : ''}</td>
                    <td data-label="Amount" className="num">
                      {formatGBP(j.invoice?.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </>
  );
}
