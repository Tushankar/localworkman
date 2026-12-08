import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
// Design tokens and element base load once, before every component sheet
import './styles/tokens.css';
import './styles/base.css';
import './styles/variables.css';
import './styles/global.css';
import './styles/homepage.css';
import './styles/search.css';
import './styles/profile.css';
import './styles/pages.css';
import './styles/advertise.css';
import './styles/portal.css';
import './styles/portal-customer.css';
import './styles/portal-trader.css';
import './styles/trader-ui.css';
import './styles/portal-admin.css';
import './styles/auth.css';
import './styles/content.css';
// Last: lifts every card onto a soft floating shadow (see elevation.css)
import './styles/elevation.css';
import './styles/motion.css';
import { initMotion } from './motion';

const rootEl = document.getElementById('root');
// Before the first render, so cards on the first screen are caught before they paint
initMotion(rootEl);

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>
);
