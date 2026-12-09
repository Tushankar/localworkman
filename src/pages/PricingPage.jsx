import { useState } from 'react';
import PricingClaimForm from '../components/pricing/PricingClaimForm';
import PricingDetailsSections from '../components/pricing/PricingDetailsSections';
import PricingTiersGrid from '../components/pricing/PricingTiersGrid';
import { ROUTES } from '../constants/routes';
import { useMarketplace } from '../hooks/useMarketplace';
import PublicInnerLayout from '../layouts/PublicInnerLayout';
import { formatGBP } from '../utils/formatters';

export default function PricingPage() {
  const { rawState } = useMarketplace();
  const [billing, setBilling] = useState('monthly');

  // Live plan prices set by the admin (settings.plans), spec 2.2
  const plans = rawState.settings?.plans || {};
  const individual = Number(plans.individual ?? rawState.settings?.subscriptionPrice ?? 50);
  const company = Number(plans.company ?? 120);
  const annual = billing === 'annual';
  // Annual billing discount set by the admin (settings.annualDiscountPct, default 16%)
  const discountPct = Number(rawState.settings?.annualDiscountPct ?? 16);
  const ANNUAL_FACTOR = 1 - discountPct / 100;
  const shown = (p) => formatGBP(annual ? Math.round(p * ANNUAL_FACTOR * 100) / 100 : p);
  // Whole-pound prices read better in running text: "£50", not "£50.00"
  const short = (p) => (Number.isInteger(p) ? `£${p}` : formatGBP(p));
  const subnote = annual
    ? 'Billed annually via Stripe, VAT invoice included'
    : 'Billed monthly via Stripe, cancel anytime, VAT invoice included';

  return (
    <PublicInnerLayout
      showStrip
      stripText={`Customers search free. Individual providers ${short(individual)} a month, companies ${short(company)}, with 0% commission.`}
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
              Customers search free. Providers pay one flat monthly fee: {short(individual)} as an
              individual, {short(company)} as a company.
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
                <span className="lw-billing-save">Save {discountPct}%</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <main className="lw-main-body has-hero-overlap">
        <div className="lw-container">
          <PricingTiersGrid individualPrice={shown(individual)} companyPrice={shown(company)} subnote={subnote} billing={billing} />
        </div>
        <PricingClaimForm />
        <div className="lw-container">
          <PricingDetailsSections individualPrice={short(individual)} companyPrice={short(company)} />
        </div>
      </main>
    </PublicInnerLayout>
  );
}
