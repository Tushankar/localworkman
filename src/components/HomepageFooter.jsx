import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../constants/routes';
import { useMarketplace } from '../hooks/useMarketplace';
import FooterDirectoryLinks from './footer/FooterDirectoryLinks';
import FooterModals from './footer/FooterModals';
import FooterServicesGrid from './footer/FooterServicesGrid';
import FooterSocialBar from './footer/FooterSocialBar';

export default function HomepageFooter({
  onSearchCategory,
  onSelectCity,
  onOpenDownloadApp,
  onOpenBusinessModal,
  onOpenInfoModal,
  onShowToast,
}) {
  const [footerModal, setFooterModal] = useState(null);
  const navigate = useNavigate();
  const { state, setCity, showToast } = useMarketplace();

  const notify = onShowToast || showToast;

  const handleSearchCategory =
    onSearchCategory ||
    ((term) => {
      const chosenCity = state.city || 'London, NW1';
      const rad = state.radius || 10;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      navigate(
        `${ROUTES.SEARCH}?q=${encodeURIComponent(term || '')}&city=${encodeURIComponent(
          chosenCity
        )}&radius=${encodeURIComponent(rad)}`
      );
    });

  const handleSelectCity =
    onSelectCity ||
    ((chosenCity) => {
      setCity(chosenCity);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      notify(`Location updated to ${chosenCity}`);
    });

  const handleOpenDownloadApp =
    onOpenDownloadApp || (() => setFooterModal({ type: 'download' }));

  const handleOpenBusinessModal =
    onOpenBusinessModal || ((mode) => setFooterModal({ type: 'business', mode }));

  const handleOpenInfoModal =
    onOpenInfoModal ||
    ((title, subtitle, body) =>
      setFooterModal({ type: 'info', title, subtitle, body }));

  const handleQuickLink = (e, link) => {
    e.preventDefault();
    if (link.href.startsWith('/')) return navigate(link.href);
    if (link.href === '#about') {
      return handleOpenInfoModal(
        'About Local Workman',
        'A UK marketplace for verified local trades',
        'Customers search, chat, lock a fixed price and pay with Klarna, free. Sole traders and limited companies pay a flat £50 a month with no lead fees or commission.'
      );
    }
    if (link.href === '#support') {
      return handleOpenInfoModal(
        'Customer care',
        'support@localworkman.co.uk',
        'For a problem with a booked job, open the job in your account and choose Raise a dispute: our team replies within 48 hours. For anything else, email support@localworkman.co.uk.'
      );
    }
    if (link.href === '#advertise') return handleOpenBusinessModal('Advertise');
    if (link.href === '#free-listing') return handleOpenBusinessModal('Free Listing');
    if (link.href === '#hiring') {
      return handleOpenInfoModal(
        'Careers at Localworkman UK',
        'Join our product, engineering & trade partnerships teams',
        'We are hiring across London, Manchester, and remote UK hubs. Roles open in TypeScript Engineering, Local SEO, and Trade Partnerships.'
      );
    }
    if (link.href === '#investors') {
      return handleOpenInfoModal(
        'Investor Relations',
        'Localworkman Ltd — UK Launch & Corporate Updates',
        'Review UK market rollout milestones, £50/mo SaaS unit economics, Klarna GMV telemetry, and governance statements for Localworkman Ltd.'
      );
    }
    handleSearchCategory(link.label);
  };

  return (
    <footer className="lw-footer-wrap">
      <div className="lw-container">
        <FooterSocialBar
          onShowToast={notify}
          onOpenDownloadApp={handleOpenDownloadApp}
        />
        <FooterServicesGrid />
        <FooterDirectoryLinks
          onSearchCategory={handleSearchCategory}
          onSelectCity={handleSelectCity}
          onQuickLink={handleQuickLink}
          onOpenInfoModal={handleOpenInfoModal}
        />
      </div>

      <FooterModals
        footerModal={footerModal}
        onClose={() => setFooterModal(null)}
        defaultCity={state.city}
        onNotify={notify}
      />
    </footer>
  );
}
