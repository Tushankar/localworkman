import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { BellIcon } from '../components/Icons';
import { portalLinkFor, useMarketplace } from '../hooks/useMarketplace';
import { categoryForLink, NOTIFY_CATEGORIES, NOTIFY_CHANNELS } from '../constants/notificationChannels';
import { fmtDateTime, timeAgo } from '../utils/time';
import { EmptyState, PageHead, Panel, Segmented, SkeletonRows, useLoad, useUrlState } from './ui';
import '../styles/v2-discovery.css';

const categoryOf = (n) => n.category || categoryForLink(n.link, n.text);
const categoryLabel = (key) => NOTIFY_CATEGORIES.find((c) => c.key === key)?.label || 'Account & security';
// "Dashboard · WhatsApp · Email" in the order the channels are listed in settings
const channelLine = (n) =>
  NOTIFY_CHANNELS.filter((c) => (n.channels || []).includes(c.key))
    .map((c) => c.label)
    .join(' · ');


export default function NotificationsPage() {
  const { t } = useTranslation();
  const { currentUser, myNotifications, markNotificationsRead } = useMarketplace();
  const navigate = useNavigate();
  const [filter, setFilter] = useUrlState('show', 'all');
  const [cat, setCat] = useUrlState('category', 'all');
  const loading = useLoad('notifications');
  const unread = myNotifications.filter((n) => !n.read).length;
  // Only offer categories this person actually has notifications in
  const catCounts = useMemo(() => {
    const counts = {};
    myNotifications.forEach((n) => {
      const k = categoryOf(n);
      counts[k] = (counts[k] || 0) + 1;
    });
    return counts;
  }, [myNotifications]);
  const catOptions = NOTIFY_CATEGORIES.filter((c) => catCounts[c.key]);
  const list = useMemo(
    () =>
      myNotifications
        .filter((n) => filter !== 'unread' || !n.read)
        .filter((n) => cat === 'all' || categoryOf(n) === cat),
    [filter, cat, myNotifications]
  );

  return (
    <div className="pt-container--narrow">
      <PageHead
        title={t('shell.notifications')}
        description="Quotes, bookings, invoices and account messages."
        actions={
          unread > 0 && (
            <button type="button" className="lw-btn lw-btn-outline" onClick={() => markNotificationsRead()}>
              {t('shell.markAllRead')}
            </button>
          )
        }
      />
      <Panel
        flush
        title={
          filter === 'unread' || cat !== 'all'
            ? `${list.length} ${filter === 'unread' ? 'unread' : `notification${list.length === 1 ? '' : 's'}`}`
            : `${myNotifications.length} notification${myNotifications.length === 1 ? '' : 's'}`
        }
        actions={
          <div className="dv-notif-filters">
            {catOptions.length > 1 && (
              <select
                className="lw-select dv-notif-cat"
                aria-label="Filter by category"
                value={cat}
                onChange={(e) => setCat(e.target.value)}
              >
                <option value="all">All categories</option>
                {catOptions.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label} ({catCounts[c.key]})
                  </option>
                ))}
              </select>
            )}
            <Segmented
              label="Filter notifications"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'unread', label: 'Unread', count: unread },
              ]}
            />
          </div>
        }
      >
        {loading ? (
          <SkeletonRows rows={5} />
        ) : list.length === 0 ? (
          <EmptyState
            icon={BellIcon}
            title={cat !== 'all' ? `Nothing in ${categoryLabel(cat).toLowerCase()}` : filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            text="New quotes, bookings and payments will appear here and in the bell at the top."
            action={
              cat !== 'all' && (
                <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setCat('all')}>
                  Show all categories
                </button>
              )
            }
          />
        ) : (
          <ul className="pt-notif-list">
            {list.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  className={`pt-pop-item pt-notif ${n.read ? '' : 'is-unread'}`}
                  onClick={() => {
                    if (!n.read) markNotificationsRead([n.id]);
                    navigate(portalLinkFor(n.link, currentUser.role));
                  }}
                >
                  <span className="pt-unread-mark" aria-hidden="true" />
                  <span className="pt-notif-text">
                    <span>{n.text}</span>
                    <time dateTime={n.at} title={fmtDateTime(n.at)}>
                      {timeAgo(n.at)}
                    </time>
                    <small className="dv-notif-meta">
                      {categoryLabel(categoryOf(n))}
                      {n.channels?.length ? ` — sent by ${channelLine(n)}` : ''}
                    </small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
