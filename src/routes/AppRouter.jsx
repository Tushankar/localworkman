import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ROUTES } from '../constants/routes';
import HomePage from '../pages/HomePage';
import PricingPage from '../pages/PricingPage';
import SearchPage from '../pages/SearchPage';
import TraderProfilePage from '../pages/TraderProfilePage';
import TrustSafetyPage from '../pages/TrustSafetyPage';

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path={ROUTES.HOME} element={<HomePage />} />
        <Route path={ROUTES.SEARCH} element={<SearchPage />} />
        <Route path={ROUTES.PRICING} element={<PricingPage />} />
        <Route path={ROUTES.TRUST_SAFETY} element={<TrustSafetyPage />} />
        <Route path={ROUTES.TRADER_PROFILE} element={<TraderProfilePage />} />
        <Route path={`${ROUTES.TRADER_PROFILE}/:id`} element={<TraderProfilePage />} />

        <Route path="/nearfind-homepage.html" element={<Navigate to={ROUTES.HOME} replace />} />
        <Route path="/search.html" element={<Navigate to={ROUTES.SEARCH} replace />} />
        <Route path="/pricing.html" element={<Navigate to={ROUTES.PRICING} replace />} />
        <Route path="/trust-safety.html" element={<Navigate to={ROUTES.TRUST_SAFETY} replace />} />
        <Route path="/trader-profile.html" element={<Navigate to={ROUTES.TRADER_PROFILE} replace />} />

        <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
      </Routes>
    </BrowserRouter>
  );
}
