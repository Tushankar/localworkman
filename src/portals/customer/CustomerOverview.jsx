import { useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { BriefcaseBusiness, Plus, Search } from 'lucide-react';
import { OPEN_STAGES } from '../../constants/defaultState';
import { useMarketplace } from '../../hooks/useMarketplace';
import { unreadCountFor } from '../../services/marketplaceService';
import { EmptyState, SkeletonRows, useLoad } from '../../portal/ui';
import { selectMyJobs } from '../../store';
import { formatGBP } from '../../utils/formatters';
import { timeAgo } from '../../utils/time';
import { needsAction } from './customerData';
import { JobAmount, JobTrack, NextStep } from './JobProgress';
import { useStickyColumns } from '../../portal/useStickyColumns';

// Timeline lines in the data use em dashes; the screen joins with commas.
const plain = (s) => String(s || '').replace(/\s+[—–]\s+/g, ', ');

export default function CustomerOverview() {
  const { t } = useTranslation();
  const { currentUser, rawState } = useMarketplace();
  const jobs = useSelector(selectMyJobs);
  const navigate = useNavigate();
  const loading = useLoad('customer-overview');
  const splitRef = useRef(null);
  useStickyColumns(splitRef, `${loading}-${jobs.length}`);

  const view = useMemo(() => {
    // Jobs waiting on the customer first, then the most recently updated
    const sorted = [...jobs].sort((a, b) => {
      const na = needsAction(a) ? 1 : 0;
      const nb = needsAction(b) ? 1 : 0;
      return nb - na || new Date(b.updatedAt) - new Date(a.updatedAt);
    });
    const waiting = jobs.filter((j) => needsAction(j));
    const active = jobs.filter((j) => OPEN_STAGES.includes(j.stage));
    const due = jobs.filter((j) => j.invoice?.status === 'DUE').reduce((s, j) => s + j.invoice.amount, 0);
    const done = jobs.filter((j) => j.stage === 'PAID & CLOSED').length;
    const paid = jobs.filter((j) => j.klarna?.status === 'PAID').reduce((s, j) => s + (j.invoice?.amount || 0), 0);
    const activity = jobs
      .flatMap((j) => (j.timeline || []).map((e, i) => ({ ...e, key: `${j.id}-${i}`, jobId: j.id })))
      .sort((a, b) => new Date(b.at) - new Date(a.at))
      .slice(0, 6);
    const nextVisit = jobs.filter((j) => j.stage === 'SCHEDULED').sort((a, b) => new Date(a.updatedAt) - new Date(b.updatedAt))[0];
    const unread = jobs
      .map((j) => ({ job: j, count: unreadCountFor(j, 'customer'), last: [...(j.messages || [])].reverse().find((m) => m.sender !== 'customer') }))
      .filter((x) => x.count > 0 && x.last)
      .sort((a, b) => new Date(b.last.at) - new Date(a.last.at))
      .slice(0, 3);
    const traderIds = [...new Set(jobs.map((j) => j.traderId).filter(Boolean))];
    const traders = traderIds.map((id) => rawState.traders.find((tr) => tr.id === id)).filter(Boolean).slice(0, 4);
    return { sorted, waiting, active, due, done, paid, activity, nextVisit, unread, traders };
  }, [jobs, rawState.traders]);

  const firstName = currentUser.name.split(' ')[0];

  if (!loading && jobs.length === 0) {
    return (
      <>
        <header className="pt-pagehead">
          <div style={{ minWidth: 0 }}>
            <h1>{t('customer.hello', { name: firstName })}</h1>
          </div>
        </header>
        <div className="pt-panel">
          <EmptyState
            icon={BriefcaseBusiness}
            title="No jobs yet"
            text="Describe what needs doing and get a fixed written price from a verified local trader. It is free."
            action={
              <div className="pt-actions" style={{ justifyContent: 'center' }}>
                <Link to="/request-quote" className="lw-btn lw-btn-primary">
                  <Plus size={16} strokeWidth={2} /> {t('customer.requestQuote')}
                </Link>
                <Link to="/search" className="lw-btn lw-btn-outline">
                  <Search size={16} strokeWidth={1.75} /> {t('customer.findTrader')}
                </Link>
              </div>
            }
          />
        </div>
      </>
    );
  }

  const w = view.waiting.length;
  const summary =
    w === 0
      ? 'Nothing is waiting on you right now.'
      : `${w} ${w === 1 ? 'job is' : 'jobs are'} waiting on you.`;

  return (
    <>
      <header className="cu-head">
        <div style={{ minWidth: 0 }}>
          <h1>{t('nav.overview')}</h1>
          <p>{summary}</p>
        </div>
        {!loading && (
          <dl className="cu-figures">
            <div>
              <dt>{t('customer.activeJobs')}</dt>
              <dd>{view.active.length}</dd>
            </div>
            <div>
              <dt>{t('customer.invoicesDue')}</dt>
              <dd>{formatGBP(view.due)}</dd>
            </div>
            <div>
              <dt>{t('customer.completed')}</dt>
              <dd>{view.done}</dd>
            </div>
            <div>
              <dt>{t('customer.paidKlarna')}</dt>
              <dd>{formatGBP(view.paid)}</dd>
            </div>
          </dl>
        )}
      </header>

      <div className="cu-split" ref={splitRef}>
        <div className="cu-split-main">
          <section aria-labelledby="cu-jobs-h">
            <div className="cu-section-head">
              <h2 id="cu-jobs-h">Your jobs</h2>
              <Link to="/customer/jobs" className="pt-link">
                All jobs and quotes
              </Link>
            </div>
            {loading ? (
              <SkeletonRows rows={4} />
            ) : (
              <div className="pt-table-wrap">
                <table className="cu-ledger">
                  <thead>
                    <tr>
                      <th scope="col">{t('customer.col.job')}</th>
                      <th scope="col">{t('customer.col.trader')}</th>
                      <th scope="col">Progress</th>
                      <th scope="col" className="num">Amount</th>
                      <th scope="col" className="num">Next step</th>
                    </tr>
                  </thead>
                  <tbody>
                    {view.sorted.slice(0, 6).map((j) => (
                      <tr key={j.id} className="is-clickable" onClick={() => navigate(`/customer/jobs/${j.id}`)}>
                        <td>
                          <Link to={`/customer/jobs/${j.id}`} className="cu-ledger-title" onClick={(e) => e.stopPropagation()}>
                            {j.title}
                          </Link>
                          <span className="cu-ledger-sub">{j.id}</span>
                        </td>
                        <td>{j.traderName}</td>
                        <td>
                          <JobTrack job={j} />
                        </td>
                        <td className="num">
                          <span className="cu-amount">
                            <JobAmount job={j} />
                          </span>
                        </td>
                        <td className="num">
                          <NextStep job={j} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="cu-footnote">Progress runs request, quote, agreed, work done, paid.</p>
          </section>

          <section aria-labelledby="cu-act-h">
            <div className="cu-section-head">
              <h2 id="cu-act-h">Recent activity</h2>
            </div>
            {loading ? (
              <SkeletonRows rows={4} />
            ) : view.activity.length === 0 ? (
              <p className="cu-footnote">Updates from your traders will show here.</p>
            ) : (
              <ol className="cu-activity">
                {view.activity.map((e) => (
                  <li key={e.key}>
                    <time dateTime={e.at}>{timeAgo(e.at)}</time>
                    <span>{plain(e.text)}</span>
                    <Link to={`/customer/jobs/${e.jobId}`}>{e.jobId}</Link>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="cu-rail" aria-label="At a glance">
          <section aria-labelledby="cu-visit-h">
            <h2 id="cu-visit-h">Next visit</h2>
            {view.nextVisit ? (
              <>
                <dl className="cu-rail-dl">
                  <dt>When</dt>
                  <dd className="pt-strong">{view.nextVisit.proposal?.arrival || view.nextVisit.preferredWindow}</dd>
                  <dt>Job</dt>
                  <dd>{view.nextVisit.title}</dd>
                  <dt>Trader</dt>
                  <dd>{view.nextVisit.traderName}</dd>
                  <dt>Where</dt>
                  <dd>
                    {view.nextVisit.address}
                    {view.nextVisit.postcode ? `, ${view.nextVisit.postcode}` : ''}
                  </dd>
                </dl>
                <div className="cu-rail-links">
                  <Link to={`/customer/messages/${view.nextVisit.id}`}>Message trader</Link>
                  <Link to={`/customer/jobs/${view.nextVisit.id}`}>Job details</Link>
                </div>
              </>
            ) : (
              <p className="cu-rail-empty">No visit booked. Accept a quote and the date shows here.</p>
            )}
          </section>

          <section aria-labelledby="cu-msg-h">
            <div className="cu-rail-head">
              <h2 id="cu-msg-h">Unread messages</h2>
              <Link to="/customer/messages">Inbox</Link>
            </div>
            {view.unread.length === 0 ? (
              <p className="cu-rail-empty">You are up to date.</p>
            ) : (
              <ul className="cu-rail-list">
                {view.unread.map(({ job, last }) => (
                  <li key={job.id}>
                    <Link to={`/customer/messages/${job.id}`}>
                      <span className="cu-rail-row">
                        <strong>{job.traderName}</strong>
                        <time dateTime={last.at}>{timeAgo(last.at)}</time>
                      </span>
                      <span className="cu-rail-text">{plain(last.text)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {view.traders.length > 0 && (
            <section aria-labelledby="cu-again-h">
              <h2 id="cu-again-h">Book again</h2>
              <ul className="cu-rail-list">
                {view.traders.map((tr) => (
                  <li key={tr.id} className="cu-again">
                    <div style={{ minWidth: 0 }}>
                      <Link to={`/request-quote?trader=${tr.id}`} className="pt-strong">
                        {tr.name}
                      </Link>
                      <span className="cu-rail-sub">{tr.category}</span>
                    </div>
                    {tr.rating != null && (
                      <span className="cu-again-score">
                        {Number(tr.rating).toFixed(2)} <small>({tr.reviews})</small>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <p className="cu-rail-note">Average rating, with review count in brackets.</p>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
