import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { BellIcon } from '../components/Icons';
import { portalPathFor, useMarketplace } from '../hooks/useMarketplace';
import { fmtDateTime, timeAgo } from '../utils/time';
import { EmptyState, PageHead, Panel, Segmented, SkeletonRows, useLoad, useUrlState } from './ui';

const linkFor = (link, role) => (link || '/').replace(/^\/(customer|trader|admin)(?=\/|$)/, portalPathFor(role));

export default function NotificationsPage() {
  const { t } = useTranslation();
  const { currentUser, myNotifications, markNotificationsRead } = useMarketplace();
  const navigate = useNavigate();
  const [filter, setFilter] = useUrlState('show', 'all');
  const loading = useLoad('notifications');
  const unread = myNotifications.filter((n) => !n.read).length;
  const list = useMemo(() => (filter === 'unread' ? myNotifications.filter((n) => !n.read) : myNotifications), [filter, myNotifications]);

  return (
    <div className="pt-container--narrow" style={{ marginInline: 'auto' }}>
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
        title={filter === 'unread' ? `${unread} unread` : `${myNotifications.length} notification${myNotifications.length === 1 ? '' : 's'}`}
        actions={
          <Segmented
            label="Filter notifications"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'unread', label: 'Unread', count: unread },
            ]}
          />
        }
      >
        {loading ? (
          <SkeletonRows rows={5} />
        ) : list.length === 0 ? (
          <EmptyState icon={BellIcon} title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'} text="New quotes, bookings and payments will appear here and in the bell at the top." />
        ) : (
          <ul style={{ listStyle: 'none', margin: 0, padding: 'var(--space-xs)' }}>
            {list.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  className={`pt-pop-item pt-notif ${n.read ? '' : 'is-unread'}`}
                  style={{ padding: 'var(--space-sm) var(--space-md)' }}
                  onClick={() => {
                    if (!n.read) markNotificationsRead([n.id]);
                    navigate(linkFor(n.link, currentUser.role));
                  }}
                >
                  <span className="pt-unread-mark" aria-hidden="true" />
                  <span className="pt-notif-text">
                    <span>{n.text}</span>
                    <time dateTime={n.at} title={fmtDateTime(n.at)}>
                      {timeAgo(n.at)}
                    </time>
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
