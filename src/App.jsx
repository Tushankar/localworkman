import MaintenanceGate from './components/MaintenanceGate';
import Toast from './components/Toast';
import { MarketplaceProvider } from './hooks/useMarketplace';
import './i18n';
import AppRouter from './routes/AppRouter';

export default function App() {
  return (
    <MarketplaceProvider>
      <MaintenanceGate>
        <AppRouter />
      </MaintenanceGate>
      <Toast />
    </MarketplaceProvider>
  );
}
