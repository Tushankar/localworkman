import Toast from './components/Toast';
import { MarketplaceProvider } from './hooks/useMarketplace';
import AppRouter from './routes/AppRouter';

export default function App() {
  return (
    <MarketplaceProvider>
      <AppRouter />
      <Toast />
    </MarketplaceProvider>
  );
}
