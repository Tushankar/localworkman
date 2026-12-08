export const TRADER_STORIES = [
  {
    biz: 'Thames & Co. Plumbing',
    loc: 'Camden Town, London NW1',
    quote:
      'Switching from pay-per-lead directories saved us over £600 a month. Every homeowner enquiry comes straight through with zero lead bidding.',
  },
  {
    biz: 'SparkRight Electrical Ltd',
    loc: 'Islington, London N1',
    quote:
      'Customers appreciate agreeing a fixed EICR or EV charger price in writing and settling via Klarna Split in 3 while we receive full payout.',
  },
  {
    biz: 'Clifton Heritage Builders',
    loc: 'Clifton, Bristol BS8',
    quote:
      'Showing verified FMB membership and £10M public liability upfront brings genuine extension surveys rather than tyre-kickers.',
  },
];

export const COMPARISON_ROWS = [
  {
    feature: 'Per-lead and enquiry fee',
    lw: '£0 (unlimited enquiries)',
    ppl: '£12 to £45 per shared lead',
    comm: '£0 upfront',
  },
  {
    feature: 'Commission on completed jobs',
    lw: '0% (keep 100% of quote)',
    ppl: '0%',
    comm: '12% to 18% of job total',
  },
  {
    feature: 'Homeowner search and quotes',
    lw: 'Free forever',
    ppl: 'Free',
    comm: 'Service fees added at checkout',
  },
  {
    feature: 'Written fixed-price quote lock',
    lw: 'Included',
    ppl: 'Not included',
    comm: 'Limited',
  },
  {
    feature: 'Klarna 0% APR customer options',
    lw: 'Pay Now, 30 Days, Split in 3',
    ppl: 'Not supported',
    comm: 'Card only',
  },
  {
    feature: 'Monthly VAT statements and CSV',
    lw: 'Automated PDF and CSV',
    ppl: 'Manual receipts',
    comm: 'Basic payout log',
  },
  {
    feature: 'Verified review protection',
    lw: 'Verified paid jobs only',
    ppl: 'Unverified submissions',
    comm: 'Post-job only',
  },
  {
    feature: 'Minimum contract term',
    lw: '30-day rolling (cancel anytime)',
    ppl: 'Credit bundle lock-in',
    comm: 'Platform exclusivity terms',
  },
];

/** FAQs with the live plan prices, e.g. pricingFaqs({ individual: '£50', company: '£120' }) */
export const pricingFaqs = ({ individual, company }) => [
  {
    q: 'What do the two provider plans include?',
    a: `Individual Service Provider (${individual}/month) gives a sole trader a verified storefront, grade badges, local lead visibility, a CRM pipeline and Klarna invoicing. Company Account (${company}/month) adds multi-worker dispatch, hiring platform traders, onboarding external staff, internal pricing, a private community chat, corporate analytics and HMRC VAT reporting.`,
  },
  {
    q: 'Can I upgrade from Individual to Company later?',
    a: 'Yes, in one step from Billing. Stripe charges only the prorated difference for the days left in your current month, then you pay the Company price from your next renewal. Our team verifies your company documents, and your ratings, reviews and job history move across.',
  },
  {
    q: 'Are there per-lead charges or hidden commission fees?',
    a: `No. Customers search and request quotes free. Providers pay one flat monthly subscription (${individual} or ${company}) with 0% commission and no lead fees.`,
  },
  {
    q: 'I work for a company on Local Workman. Do I need my own plan?',
    a: 'No. When a company onboards you as external staff, your account is created and sponsored by them, so there is nothing to pay while you work through that company.',
  },
  {
    q: 'Do I receive HMRC-compliant VAT invoices?',
    a: 'Every Stripe billing cycle generates an itemised GBP VAT statement showing net cost and 20% UK VAT for your accounts.',
  },
  {
    q: 'How does Klarna settle customer invoices?',
    a: 'When a customer accepts a fixed-price quote, they can pay via Klarna Pay Now, Pay in 30 Days, or Pay in 3 interest-free instalments while you are paid in full in GBP.',
  },
];
