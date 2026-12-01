import { useState } from 'react';
import PricingClaimForm from '../components/pricing/PricingClaimForm';
import PricingDetailsSections from '../components/pricing/PricingDetailsSections';
import PricingTiersGrid from '../components/pricing/PricingTiersGrid';
import { ROUTES } from '../constants/routes';
import PublicInnerLayout from '../layouts/PublicInnerLayout';

export default function PricingPage() {
  const [billing, setBilling] = useState('monthly');

  const proPrice = billing === 'annual' ? '£42.00' : '£50.00';
  const proSubnote =
    billing === 'annual'
      ? '£504.00 billed annually via Stripe (VAT invoice included)'
      : 'Billed monthly via Stripe, cancel anytime (VAT invoice included)';

  return (
    <PublicInnerLayout
      showStrip
      stripText="Households search free forever; Trade Pro is £50 per month with 0% commission."
      stripLinkText="Trust and Safety standards"
      stripLinkTo={ROUTES.TRUST_SAFETY}
    >
      <section className="lw-page-hero">
        <div className="lw-hero-grid-lines" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="lw-container">
          <div className="lw-page-hero-inner">
            <h1 className="lw-hero-h1">Flat monthly pricing for UK trades.</h1>
            <p className="lw-hero-lead">
              Homeowners search free. Trade Pro is one flat monthly fee.
            </p>

            <div className="lw-billing-toggle" role="group" aria-label="Billing frequency">
              <button
                type="button"
                className={`lw-billing-btn ${billing === 'monthly' ? 'is-active' : ''}`}
                onClick={() => setBilling('monthly')}
              >
                Monthly billing
              </button>
              <button
                type="button"
                className={`lw-billing-btn ${billing === 'annual' ? 'is-active' : ''}`}
                onClick={() => setBilling('annual')}
              >
                Annual billing
                <span className="lw-billing-save">Save 16%</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <main className="lw-main-body has-hero-overlap">
        <div className="lw-container">
          <PricingTiersGrid proPrice={proPrice} proSubnote={proSubnote} />
        </div>
        <PricingClaimForm />
        <div className="lw-container">
          <PricingDetailsSections />
        </div>
      </main>
    </PublicInnerLayout>
  );
}
