import { Link } from 'react-router-dom';
import HomepageFooter from '../components/HomepageFooter';
import PublicTopbar from '../components/PublicTopbar';
import { portalPathFor, useMarketplace } from '../hooks/useMarketplace';
import { useScrollState } from '../hooks/useScrollState';

export default function PublicInnerLayout({
  children,
  showStrip = false,
  stripText,
  stripLinkText,
  stripLinkTo,
  showFooter = true,
}) {
  const { currentUser, myNotifications, myJobs } = useMarketplace();
  const { isScrolled } = useScrollState(20, 360);
  const home = currentUser ? portalPathFor(currentUser.role) : null;
  const unreadCount = myNotifications.filter((n) => !n.read).length;
  const openJobs = myJobs.filter(
    (j) => !['PAID & CLOSED', 'CANCELLED', 'DECLINED'].includes(j.stage)
  ).length;

  return (
    <>
      {showStrip && (
        <div className="lw-strip-banner">
          {currentUser ? (
            <>
              <span>
                Welcome back, {currentUser.name.split(' ')[0]}.{' '}
                {currentUser.role === 'admin'
                  ? `${unreadCount} admin update${unreadCount === 1 ? '' : 's'} waiting.`
                  : `${openJobs} open job${openJobs === 1 ? '' : 's'}, ${unreadCount} unread update${unreadCount === 1 ? '' : 's'}.`}
              </span>
              <Link to={currentUser.role === 'trader' ? '/trader/leads' : home}>
                {currentUser.role === 'trader'
                  ? 'Open my CRM'
                  : currentUser.role === 'admin'
                    ? 'Open admin panel'
                    : 'Go to my jobs'}
              </Link>
            </>
          ) : (
            <>
              <span>{stripText}</span>
              {stripLinkTo && stripLinkText && (
                <Link to={stripLinkTo}>{stripLinkText}</Link>
              )}
            </>
          )}
        </div>
      )}

      <header className={`lw-header is-compact ${isScrolled ? 'is-scrolled' : ''}`}>
        <div className="lw-container">
          <PublicTopbar />
        </div>
      </header>

      {children}

      {showFooter && <HomepageFooter />}
    </>
  );
}
