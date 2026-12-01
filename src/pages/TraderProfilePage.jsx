import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import TraderDetailsSections from '../components/profile/TraderDetailsSections';
import TraderOverviewCard from '../components/profile/TraderOverviewCard';
import TraderQuoteSidebar from '../components/profile/TraderQuoteSidebar';
import { ROUTES, searchPath } from '../constants/routes';
import { useMarketplace } from '../hooks/useMarketplace';
import PublicInnerLayout from '../layouts/PublicInnerLayout';
import NotFoundPage from './NotFoundPage';

export default function TraderProfilePage() {
  const { id: paramId } = useParams();
  const [searchParams] = useSearchParams();
  const { state, rawState, showToast, currentUser, createJobRequest } =
    useMarketplace();

  const tid = paramId || searchParams.get('id');
  const trader = tid
    ? state.allTraders?.find((t) => t.id === tid) ||
      state.traders.find((t) => t.id === tid)
    : null;

  // No id: send people to browse. Unknown id: say so rather than show someone else.
  if (!tid) return <Navigate to={ROUTES.SEARCH} replace />;
  if (!trader) {
    return (
      <NotFoundPage
        title="We couldn’t find that trader"
        message="This profile may have been removed or the link may be incomplete."
        action={{ to: ROUTES.SEARCH, label: 'Browse traders' }}
      />
    );
  }

  return (
    <PublicInnerLayout>
      <main className="lw-container profile-page-wrap">
        <nav className="profile-breadcrumb" aria-label="Breadcrumb">
          <Link to={ROUTES.HOME}>Home</Link>
          <span aria-hidden="true">/</span>
          <Link to={searchPath({ q: trader.category })}>{trader.category}</Link>
          <span aria-hidden="true">/</span>
          <span style={{ color: 'var(--color-ink)', fontWeight: 600 }}>
            {trader.name}
          </span>
        </nav>

        <div className="profile-grid">
          <div>
            <TraderOverviewCard
              trader={trader}
              rawState={rawState}
              onShowToast={showToast}
            />
            <TraderDetailsSections trader={trader} />
          </div>

          <TraderQuoteSidebar
            trader={trader}
            defaultPostcode={state.city}
            currentUser={currentUser}
            createJobRequest={createJobRequest}
          />
        </div>
      </main>
    </PublicInnerLayout>
  );
}
