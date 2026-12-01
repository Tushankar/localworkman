import { useState } from 'react';
import { useMarketplace } from '../hooks/useMarketplace';
import FooterDirectoryLinks from './footer/FooterDirectoryLinks';
import FooterModals from './footer/FooterModals';
import FooterServicesGrid from './footer/FooterServicesGrid';
import FooterSocialBar from './footer/FooterSocialBar';

/**
 * Site-wide footer. Every directory, company and legal entry is a real route;
 * the only pop-up is the "app is coming" sign-up behind the store badges.
 * The homepage passes onOpenDownloadApp to share its own modal.
 */
export default function HomepageFooter({ onOpenDownloadApp }) {
  const [footerModal, setFooterModal] = useState(null);
  const { showToast } = useMarketplace();

  return (
    <footer className="lw-footer-wrap">
      <div className="lw-container">
        <FooterSocialBar
          onOpenDownloadApp={onOpenDownloadApp || (() => setFooterModal({ type: 'download' }))}
        />
        <FooterServicesGrid />
        <FooterDirectoryLinks />
      </div>

      <FooterModals
        footerModal={footerModal}
        onClose={() => setFooterModal(null)}
        onNotify={showToast}
      />
    </footer>
  );
}
