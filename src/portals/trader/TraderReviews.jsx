import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { StarFilledIcon, StarIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { fmtDate, timeAgo } from '../../utils/time';
import { Avatar, EmptyState, Field, PageHead, Panel, SkeletonRows, StatRow, Tabs, useLoad, useUrlState } from '../../portal/ui';
import { useTraderJobs } from './common';

const sinceMonth = (iso) => new Date(iso).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

export default function TraderReviews() {
  const { t } = useTranslation();
  const { myTrader } = useMarketplace();
  const jobs = useTraderJobs();
  const loading = useLoad('trader-reviews');
  const [show, setShow] = useUrlState('show', 'all');
  // One reply form open at a time, so the screen keeps a single primary action
  const [replyingId, setReplyingId] = useState(null);

  const reviews = useMemo(
    () =>
      jobs
        .filter((j) => j.review)
        .sort((a, b) => new Date(b.review.at) - new Date(a.review.at)),
    [jobs]
  );
  const replies = myTrader.reviewReplies || {};
  const unanswered = reviews.filter((j) => !replies[j.id]);
  const list = show === 'unanswered' ? unanswered : reviews;
  const avg = reviews.length ? reviews.reduce((s, j) => s + j.review.rating, 0) / reviews.length : 0;
  const dist = [5, 4, 3, 2, 1].map((r) => ({ r, n: reviews.filter((j) => j.review.rating === r).length }));
  const oldest = reviews[reviews.length - 1];
  const oldestUnanswered = unanswered[unanswered.length - 1];

  return (
    <div className="tp">
      <PageHead title={t('nav.reviews')} description="What customers said after each job. Reviews unlock only after a customer pays through Klarna, and your replies are public." />
      <StatRow
        items={[
          { label: 'Public rating', value: myTrader.reviews ? Number(myTrader.rating).toFixed(2) : 'None yet', sub: myTrader.reviews ? `from ${myTrader.reviews} reviews` : '' },
          { label: 'Reviews on Local Workman jobs', value: reviews.length, sub: oldest ? `since ${sinceMonth(oldest.review.at)}` : '' },
          { label: 'Average on these jobs', value: reviews.length ? avg.toFixed(2) : 'None yet', sub: reviews.length ? 'out of 5' : '' },
          { label: 'Awaiting your reply', value: unanswered.length, sub: oldestUnanswered ? `oldest ${timeAgo(oldestUnanswered.review.at)}` : '' },
        ]}
      />

      <div className="tu-main">
        <section className="pt-panel" aria-label="Customer reviews">
          <Tabs
            label="Filter reviews"
            value={show}
            onChange={setShow}
            tabs={[
              { value: 'all', label: 'All', count: reviews.length },
              { value: 'unanswered', label: 'Unanswered', count: unanswered.length },
            ]}
          />
          {loading ? (
            <SkeletonRows rows={3} />
          ) : list.length === 0 ? (
            <EmptyState
              icon={StarIcon}
              title={reviews.length ? 'Every review has a reply' : 'No reviews yet'}
              text={reviews.length ? 'Nice work. New ones will appear here.' : 'After a customer pays an invoice, they are invited to rate the job. Their review shows here and on your storefront.'}
              action={
                !reviews.length && (
                  <Link className="lw-btn lw-btn-outline" to="/trader/leads">
                    {t('nav.leads')}
                  </Link>
                )
              }
            />
          ) : (
            <ul className="tu-list">
              {list.map((j) => (
                <ReviewItem
                  key={j.id}
                  job={j}
                  reply={replies[j.id]}
                  open={replyingId === j.id}
                  onOpen={() => setReplyingId(j.id)}
                  onClose={() => setReplyingId((cur) => (cur === j.id ? null : cur))}
                />
              ))}
            </ul>
          )}
        </section>

        <Panel
          className="tu-sticky"
          as="aside"
          title="Rating breakdown"
          actions={reviews.length > 0 && <span className="tu-small tu-faint">All {reviews.length} on Local Workman jobs</span>}
        >
          {reviews.length === 0 ? (
            <p className="tu-muted" style={{ margin: 0 }}>
              Appears once you have a review.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {dist.map(({ r, n }) => (
                <div key={r} style={{ display: 'grid', gridTemplateColumns: '56px minmax(0, 1fr) 36px', alignItems: 'center', gap: 10 }}>
                  <span className="tu-small tu-muted tu-nowrap">
                    {r} star{r === 1 ? '' : 's'}
                  </span>
                  <div className="tu-bar" aria-hidden="true">
                    <span style={{ width: `${Math.round((n / reviews.length) * 100)}%` }} />
                  </div>
                  <span className="tu-small tu-num tu-r">{n}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

function ReviewStars({ value }) {
  return (
    <span className="tu-stars" role="img" aria-label={`${value} out of 5 stars`} style={{ flexShrink: 0 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= value ? undefined : 'is-off'} style={{ display: 'inline-flex' }}>
          <StarFilledIcon size={16} />
        </span>
      ))}
    </span>
  );
}

function ReviewItem({ job, reply, open, onOpen, onClose }) {
  const { t } = useTranslation();
  const { replyToReview } = useMarketplace();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const first = (job.customer || '').split(' ')[0];

  const submit = (e) => {
    e.preventDefault();
    if (text.trim().length < 2) {
      setError('Write a short reply.');
      return;
    }
    const res = replyToReview.silent(job.id, text);
    if (res.ok) {
      onClose();
      setText('');
    } else setError(res.error);
  };

  return (
    <li style={{ display: 'grid', gap: 8, justifyContent: 'stretch' }}>
      <div className="tu-between" style={{ alignItems: 'flex-start' }}>
        <div className="tu-row" style={{ gap: 10, alignItems: 'flex-start' }}>
          <Avatar name={job.customer} />
          <div style={{ display: 'grid', minWidth: 0 }}>
            <span className="tu-strong">{job.customer}</span>
            <span className="tu-small tu-faint">
              {fmtDate(job.review.at)},{' '}
              <Link className="tu-link" to={`/trader/jobs/${job.id}`}>
                {job.title}
              </Link>
            </span>
          </div>
        </div>
        <ReviewStars value={job.review.rating} />
      </div>
      <p style={{ margin: 0, maxWidth: '72ch' }}>{job.review.text}</p>
      {reply ? (
        <div style={{ display: 'grid', gap: 2, maxWidth: '72ch', padding: '10px 12px', borderRadius: 8, background: 'var(--tu-well)' }}>
          <span className="tu-small tu-strong">
            {t('trader.yourReply')}, {fmtDate(reply.at)}
          </span>
          <p className="tu-muted" style={{ margin: 0 }}>
            {reply.text}
          </p>
        </div>
      ) : open ? (
        <form onSubmit={submit} className="tu-form" style={{ gap: 8, maxWidth: '72ch' }}>
          <Field label={`Reply to ${first}`} error={error} help="Public, shown under the review on your storefront." htmlFor={`rr-${job.id}`}>
            {(a) => (
              <textarea
                {...a}
                className="lw-textarea"
                style={{ minHeight: 80 }}
                rows={3}
                autoFocus
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setError('');
                }}
              />
            )}
          </Field>
          <div className="tu-row">
            <button type="submit" className="lw-btn lw-btn-primary lw-btn-sm">
              {t('trader.postReply')}
            </button>
            <button type="button" className="lw-btn tu-btn-quiet lw-btn-sm" onClick={onClose}>
              {t('action.cancel')}
            </button>
          </div>
        </form>
      ) : (
        <div>
          <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={onOpen}>
            {t('trader.reply')}
            <span className="visually-hidden"> to {job.customer}</span>
          </button>
        </div>
      )}
    </li>
  );
}
