import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { StarIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { fmtDate } from '../../utils/time';
import { EmptyState, Field, PageHead, Panel, SkeletonRows, Stars, StatRow, useLoad, useUrlState, Segmented } from '../../portal/ui';
import { useTraderJobs } from './common';

export default function TraderReviews() {
  const { t } = useTranslation();
  const { myTrader } = useMarketplace();
  const jobs = useTraderJobs();
  const loading = useLoad('trader-reviews');
  const [show, setShow] = useUrlState('show', 'all');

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

  return (
    <>
      <PageHead title={t('nav.reviews')} description="Reviews unlock only after a customer pays through Klarna, so every one here is from a real, paid job." />
      <StatRow
        items={[
          { label: 'Public rating', value: myTrader.reviews ? Number(myTrader.rating).toFixed(2) : 'None yet', sub: myTrader.reviews ? `from ${myTrader.reviews} reviews` : '' },
          { label: 'Reviews on Local Workman jobs', value: reviews.length },
          { label: 'Average on these jobs', value: reviews.length ? avg.toFixed(1) : 'None yet' },
          { label: 'Awaiting your reply', value: unanswered.length },
        ]}
      />
      <div className="pt-grid pt-grid--main">
        <Panel
          flush
          title={show === 'unanswered' ? 'Awaiting your reply' : 'All reviews'}
          actions={
            <Segmented
              label="Filter reviews"
              value={show}
              onChange={setShow}
              options={[
                { value: 'all', label: 'All', count: reviews.length },
                { value: 'unanswered', label: 'Unanswered', count: unanswered.length },
              ]}
            />
          }
        >
          {loading ? (
            <SkeletonRows rows={3} />
          ) : list.length === 0 ? (
            <EmptyState
              icon={StarIcon}
              title={reviews.length ? 'Every review has a reply' : 'No reviews yet'}
              text={reviews.length ? 'Nice work. New ones will appear here.' : 'After a customer pays an invoice, they are invited to rate the job. Their review shows here and on your storefront.'}
              action={!reviews.length && <Link className="lw-btn lw-btn-outline" to="/trader/leads">{t('nav.leads')}</Link>}
            />
          ) : (
            <ul className="tr-reviews">
              {list.map((j) => (
                <ReviewItem key={j.id} job={j} reply={replies[j.id]} />
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Rating breakdown" description="Across reviews on Local Workman jobs.">
          {reviews.length === 0 ? (
            <p className="pt-muted" style={{ margin: 0 }}>Appears once you have a review.</p>
          ) : (
            <div className="pt-bars">
              {dist.map(({ r, n }) => (
                <div className="pt-bar" key={r}>
                  <span>
                    {r} star{r === 1 ? '' : 's'}
                  </span>
                  <span className="pt-bar-track">
                    <span className="pt-bar-fill" style={{ display: 'block', transform: `scaleX(${reviews.length ? n / reviews.length : 0})` }} />
                  </span>
                  <b>{n}</b>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}

function ReviewItem({ job, reply }) {
  const { t } = useTranslation();
  const { replyToReview } = useMarketplace();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (text.trim().length < 2) {
      setError('Write a short reply.');
      return;
    }
    const res = replyToReview.silent(job.id, text);
    if (res.ok) {
      setOpen(false);
      setText('');
    } else setError(res.error);
  };

  return (
    <li className="tr-review">
      <div className="tr-review-head">
        <Stars value={job.review.rating} />
        <span className="pt-strong">{job.customer}</span>
        <span className="pt-muted pt-small">
          {fmtDate(job.review.at)}, <Link className="pt-link" to={`/trader/jobs/${job.id}`}>{job.title}</Link>
        </span>
      </div>
      <p className="tr-review-text">{job.review.text}</p>
      {reply ? (
        <div className="tr-reply">
          <span className="pt-strong pt-small">{t('trader.yourReply')}, {fmtDate(reply.at)}</span>
          <p>{reply.text}</p>
        </div>
      ) : open ? (
        <form onSubmit={submit} className="pt-form" style={{ gap: 'var(--space-xs)' }}>
          <Field label={t('trader.yourReply')} error={error} help="Public, shown under the review on your storefront." htmlFor={`rr-${job.id}`}>
            {(a) => (
              <textarea
                {...a}
                className="lw-textarea"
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
          <div className="pt-row">
            <button type="submit" className="lw-btn lw-btn-outline">
              {t('trader.postReply')}
            </button>
            <button type="button" className="lw-btn pt-btn-ghost" onClick={() => setOpen(false)}>
              {t('action.cancel')}
            </button>
          </div>
        </form>
      ) : (
        <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setOpen(true)}>
          {t('trader.reply')}
        </button>
      )}
    </li>
  );
}
