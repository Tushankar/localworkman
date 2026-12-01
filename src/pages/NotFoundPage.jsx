import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../constants/routes';
import PublicInnerLayout from '../layouts/PublicInnerLayout';

/**
 * Shown for unknown URLs, and reused for missing records (e.g. a trader profile
 * that no longer exists) by passing a title, message and primary action.
 */
export default function NotFoundPage({
  title = 'We couldn’t find that page',
  message = 'The link may be out of date, or the page may have moved.',
  action = { to: ROUTES.HOME, label: 'Go to the homepage' },
}) {
  useEffect(() => {
    document.title = `${title} | Local Workman`;
  }, [title]);

  return (
    <PublicInnerLayout>
      <main className="ct-page">
        <div className="lw-container ct-missing">
          <h1>{title}</h1>
          <p>{message}</p>
          <div className="ct-missing-actions">
            <Link to={action.to} className="lw-btn lw-btn-primary">
              {action.label}
            </Link>
            <Link to={ROUTES.SEARCH} className="lw-btn lw-btn-outline">
              Find a tradesperson
            </Link>
            <Link to={ROUTES.HELP} className="lw-btn lw-btn-outline">
              Help centre
            </Link>
          </div>
        </div>
      </main>
    </PublicInnerLayout>
  );
}
