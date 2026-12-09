import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ChatIcon, CheckIcon, FlagIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { ChatThread } from '../../portal/job/ChatThread';
import { downloadCSV } from '../../utils/exporters';
import { fmtDateTime, timeAgo } from '../../utils/time';
import { Badge, ConfirmDialog, Dialog, EmptyState, PageHead, Panel, SkeletonRows, Tabs, useLoad, useUrlState } from '../../portal/ui';
import { ExportButtons, FLAG_TONE, Pager, usePaged } from './adminKit';

const CATEGORIES = ['Contact Leakage', 'Anti-Circumvention', 'Profanity / Harassment', 'Price Anomaly', 'Fraud / Anomaly', 'Repeat offender', 'User report'];
const RULES = [
  ['abuse', 'Abuse & harassment', 'Profanity, threats and slurs'],
  ['contactLeak', 'Contact leakage', 'Phones, emails and spelled-out digits'],
  ['offPlatform', 'Off-platform payments', 'External links and bypass requests'],
  ['allowContactAfterBooking', 'Post-booking contact', 'Unlocked once a booking is confirmed'],
];

export default function AdminModeration() {
  const { t } = useTranslation();
  const { rawState: s, resolveFlag, showToast } = useMarketplace();
  const [tab, setTab] = useUrlState('tab', 'open');
  const [cat, setCat] = useUrlState('category', 'all');
  const [inspect, setInspect] = useState(null);
  const [suspendFlag, setSuspendFlag] = useState(null);
  const loading = useLoad(`admin-mod-${tab}`);

  const open = s.moderationQueue.filter((f) => f.status === 'Open');
  const list = useMemo(
    () =>
      s.moderationQueue
        .filter((f) => (tab === 'open' ? f.status === 'Open' : f.status !== 'Open'))
        .filter((f) => cat === 'all' || f.category === cat),
    [s.moderationQueue, tab, cat]
  );
  const paged = usePaged(list, 15);
  const inspectJob = inspect && s.jobs.find((j) => j.id === inspect.jobId);

  const act = (f, action) => {
    const res = resolveFlag(f.id, action);
    if (res.ok) showToast(`${f.id} ${action === 'dismiss' ? 'dismissed' : action === 'warn' ? 'resolved, user warned' : action === 'suspend' ? 'resolved, user suspended' : 'resolved'}`);
  };

  return (
    <>
      <PageHead
        title={t('admin.moderation')}
        description="Messages, profiles, reviews and price changes the AI pipeline blocked or flagged before they reached anyone."
        actions={
          <ExportButtons
            onCsv={() =>
              downloadCSV(
                s.moderationQueue,
                [
                  { key: 'id', label: 'Flag' },
                  { key: 'at', label: 'When' },
                  { key: 'user', label: 'User' },
                  { key: 'role', label: 'Role' },
                  { key: 'context', label: 'Context' },
                  { key: 'category', label: 'Category' },
                  { key: 'trigger', label: 'Trigger' },
                  { key: 'snippet', label: 'Snippet' },
                  { key: 'jobId', label: 'Job' },
                  { key: 'status', label: 'Status' },
                ],
                'moderation-flags.csv'
              )
            }
          />
        }
      />

      <div className="pt-grid pt-grid--main">
        <Panel flush>
          <Tabs
            label="Queue"
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'open', label: t('admin.open'), count: open.length },
              { value: 'done', label: t('admin.resolved'), count: s.moderationQueue.length - open.length },
            ]}
          />
          <div className="pt-toolbar">
            <label className="visually-hidden" htmlFor="mod-cat">
              Category
            </label>
            <select id="mod-cat" className="lw-select pt-select-compact" value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="all">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <span className="pt-spacer" />
            <span className="pt-muted pt-small pt-num">
              {list.length} {list.length === 1 ? 'flag' : 'flags'}
            </span>
          </div>

          {loading ? (
            <SkeletonRows rows={4} />
          ) : list.length === 0 ? (
            <EmptyState
              icon={tab === 'open' ? CheckIcon : FlagIcon}
              title={tab === 'open' ? 'Queue is clear' : 'Nothing resolved yet'}
              text={tab === 'open' ? 'New AI flags land here the moment a message or price change is blocked.' : 'Flags you dismiss, resolve, warn or suspend on are kept here.'}
            />
          ) : (
            <ul className="ad-flags">
              {paged.rows.map((f) => {
                const job = f.jobId && s.jobs.find((j) => j.id === f.jobId);
                return (
                  <li key={f.id} className="ad-flag">
                    <div className="ad-flag-head">
                      <Badge tone={FLAG_TONE[f.category]}>{f.category}</Badge>
                      <span className="pt-strong">{f.user}</span>
                      <span className="pt-muted">
                        {f.role}, {f.context}
                      </span>
                      <span className="pt-spacer" />
                      <time className="pt-muted pt-small" dateTime={f.at} title={fmtDateTime(f.at)}>
                        {timeAgo(f.at)}
                      </time>
                    </div>
                    <blockquote className="ad-snippet">{f.snippet}</blockquote>
                    <div className="ad-flag-meta">
                      <span>
                        Trigger: <b>{f.trigger}</b>
                      </span>
                      <span>{f.id}</span>
                      {f.userId && (
                        <span>
                          Strikes: <b>{s.users.find((u) => u.id === f.userId)?.moderationStrikes || 0} of 3</b>
                        </span>
                      )}
                      {f.jobId && (job ? <Link className="pt-link" to={`/admin/jobs/${f.jobId}`}>{f.jobId}</Link> : <span>{f.jobId} (archived)</span>)}
                      {f.status !== 'Open' && (
                        <span>
                          {f.status}
                          {f.resolvedBy ? ` by ${f.resolvedBy}` : ''}
                        </span>
                      )}
                    </div>
                    {f.status === 'Open' && (
                      <div className="pt-row">
                        {job && (
                          <button type="button" className="lw-btn pt-btn-ghost lw-btn-sm" onClick={() => setInspect(f)}>
                            <ChatIcon size={14} /> Inspect conversation
                          </button>
                        )}
                        <span className="pt-spacer" />
                        <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => act(f, 'dismiss')}>
                          {t('admin.dismiss')}
                        </button>
                        <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => act(f, 'resolve')}>
                          {t('admin.resolve')}
                        </button>
                        <button
                          type="button"
                          className="lw-btn lw-btn-outline lw-btn-sm"
                          disabled={!f.userId}
                          title={f.userId ? undefined : 'No linked account to warn'}
                          onClick={() => act(f, 'warn')}
                        >
                          {t('admin.warn')}
                        </button>
                        <button
                          type="button"
                          className="lw-btn pt-btn-danger lw-btn-sm"
                          disabled={!f.userId}
                          title={f.userId ? undefined : 'No linked account to suspend'}
                          onClick={() => setSuspendFlag(f)}
                        >
                          {t('admin.suspend')}
                        </button>
                      </div>
                    )}
                    {f.status === 'Open' && !f.userId && <p className="pt-muted pt-small" style={{ margin: 0 }}>Guest or legacy account: warn and suspend are unavailable.</p>}
                  </li>
                );
              })}
            </ul>
          )}
          <Pager {...paged} />
        </Panel>

        <Panel
          title="Active rules"
          className="ad-side-panel"
          actions={
            <Link to="/admin/settings" className="pt-link">
              Edit rules
            </Link>
          }
        >
          <ul className="ad-rules">
            {RULES.map(([k, title, detail]) => {
              const on = !!s.settings.moderation[k];
              return (
                <li key={k}>
                  <span className="ad-rule-body">
                    <strong>{title}</strong>
                    <small>{detail}</small>
                  </span>
                  <span className={`ad-rule-state ${on ? 'is-on' : 'is-off'}`}>
                    <span className="ad-dot" aria-hidden="true" />
                    {on ? 'On' : 'Off'}
                  </span>
                </li>
              );
            })}
            <li>
              <span className="ad-rule-body">
                <strong>Quote spike threshold</strong>
                <small>Flag quotes exceeding estimate by</small>
              </span>
              <span className="ad-rule-val pt-num">{s.settings.moderation.priceAnomalyPct}%</span>
            </li>
          </ul>
        </Panel>
      </div>

      <Dialog open={!!inspect} onClose={() => setInspect(null)} wide title={inspect ? `Conversation on ${inspect.jobId}` : ''} description={inspectJob ? `${inspectJob.customer} and ${inspectJob.traderName}. The blocked message was never delivered.` : ''}>
        {inspectJob && (
          <div className="ad-inspect">
            <ChatThread job={inspectJob} viewer="admin" />
          </div>
        )}
      </Dialog>

      <ConfirmDialog
        open={!!suspendFlag}
        onClose={() => setSuspendFlag(null)}
        danger
        title={suspendFlag ? `Suspend ${suspendFlag.user}?` : ''}
        description="The flag is resolved and the account is suspended straight away. You can reinstate from the user's page."
        confirmLabel={t('admin.suspend')}
        onConfirm={() => {
          act(suspendFlag, 'suspend');
          setSuspendFlag(null);
        }}
      />
    </>
  );
}
