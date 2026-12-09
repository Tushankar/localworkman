import { useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { BriefcaseIcon, PlusIcon, SearchIcon } from '../../components/Icons';
import { OPEN_STAGES } from '../../constants/defaultState';
import { useMarketplace } from '../../hooks/useMarketplace';
import { unreadCountFor } from '../../services/marketplaceService';
import { EmptyState, PageHead, Panel, SkeletonRows, StatRow, useLoad } from '../../portal/ui';
import { selectMyJobs } from '../../store';
import { formatGBP } from '../../utils/formatters';
import { timeAgo } from '../../utils/time';
import { needsAction } from './customerData';
import { JobAmount, JobTrack, NextStep } from './JobProgress';
import { useStickyColumns } from '../../portal/useStickyColumns';

// Timeline lines in the data use em dashes and internal phrasing; polish for customers.
const plain = (s) => String(s || '').replace(/\s+[—–]\s+/g, ', ');
const humanizeActivity = (s) =>
  plain(s)
    .replace(/^Quote v1 sent\b/i, 'Quote received')
    .replace(/^Quote v\d+ sent\b/i, 'Updated quote received')
    .replace(/^Proposal locked,\s*scheduled\b/i, 'Booking confirmed');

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
      .flatMap((j) => (j.timeline || []).map((e, i) => ({ ...e, key: `${j.id}-${i}`, jobId: j.id, jobTitle: j.title })))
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
        <PageHead
          title={t('customer.hello', { name: firstName })}
          description="Request quotes, track booked jobs and pay securely with Klarna."
        />
        <div className="pt-panel">
          <EmptyState
            icon={BriefcaseIcon}
            title="No jobs yet"
            text="Describe what needs doing and get a fixed written price from a verified local trader. It is free."
            action={
              <div className="pt-actions" style={{ justifyContent: 'center' }}>
                <Link to="/request-quote" className="lw-btn lw-btn-primary">
                  <PlusIcon size={16} strokeWidth={1.85} /> {t('customer.requestQuote')}
                </Link>
                <Link to="/search" className="lw-btn lw-btn-outline">
                  <SearchIcon size={16} strokeWidth={1.65} /> {t('customer.findTrader')}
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
      <PageHead
        title={t('customer.hello', { name: firstName })}
        description={summary}
        actions={
          <>
            <Link to="/search" className="lw-btn lw-btn-outline">
              <SearchIcon size={16} strokeWidth={1.65} /> {t('customer.findTrader')}
            </Link>
            <Link to="/request-quote" className="lw-btn lw-btn-primary">
              <PlusIcon size={16} strokeWidth={1.85} /> {t('customer.requestQuote')}
            </Link>
          </>
        }
      />
      {!loading && (
        <StatRow
          items={[
            { label: t('customer.activeJobs'), value: view.active.length },
            { label: t('customer.invoicesDue'), value: formatGBP(view.due) },
            { label: t('customer.completed'), value: view.done },
            { label: t('customer.paidKlarna'), value: formatGBP(view.paid) },
          ]}
        />
      )}

      <div className="pt-grid pt-grid--main" ref={splitRef}>
        <div className="pt-stack">
          <Panel
            title="Your jobs"
            actions={
              <Link to="/customer/jobs" className="pt-link">
                All jobs and quotes
              </Link>
            }
            flush
          >
            {loading ? (
              <SkeletonRows rows={4} />
            ) : (
              <ul className="cu-joblist">
                {view.sorted.slice(0, 6).map((j) => (
                  <li key={j.id} onClick={() => navigate(`/customer/jobs/${j.id}`)}>
                    <div className="cu-jobrow-main">
                      <Link to={`/customer/jobs/${j.id}`} className="cu-ledger-title" onClick={(e) => e.stopPropagation()}>
                        {j.title}
                      </Link>
                      <span className="cu-jobrow-meta">
                        {j.id} · {j.traderName}
                      </span>
                      <JobTrack job={j} />
                    </div>
                    <div className="cu-jobrow-end" onClick={(e) => e.stopPropagation()}>
                      <span className="cu-amount">
                        <JobAmount job={j} />
                      </span>
                      <span className="cu-jobrow-act">
                        <NextStep job={j} />
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="Recent activity"
            flush={!loading && view.activity.length > 0}
            actions={
              !loading &&
              view.activity.length > 0 && (
                <Link to="/customer/jobs" className="pt-link">
                  View jobs
                </Link>
              )
            }
          >
            {loading ? (
              <SkeletonRows rows={4} />
            ) : view.activity.length === 0 ? (
              <p className="cu-rail-empty">Updates from your traders will show here.</p>
            ) : (
              <ol className="cu-timeline">
                {view.activity.map((e, i) => (
                  <li key={e.key}>
                    <Link to={`/customer/jobs/${e.jobId}`} className="cu-timeline-link">
                      <span className={`cu-timeline-dot${i === 0 ? ' is-latest' : ''}`} aria-hidden="true" />
                      <span className="cu-timeline-body">
                        <span className="cu-timeline-title">{humanizeActivity(e.text)}</span>
                        <span className="cu-timeline-meta">
                          {e.jobTitle ? `${e.jobTitle} · ${e.jobId}` : e.jobId}
                        </span>
                      </span>
                      <time dateTime={e.at}>{timeAgo(e.at)}</time>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>

        <div className="pt-stack">
          <Panel title="Next visit">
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
          </Panel>

          <Panel
            title="Unread messages"
            actions={
              <Link to="/customer/messages" className="pt-link">
                Inbox
              </Link>
            }
          >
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
          </Panel>

          {view.traders.length > 0 && (
            <Panel title="Book again">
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
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
