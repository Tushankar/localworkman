import { useState } from 'react';

export default function PricingClaimForm() {
  const [mobileInput, setMobileInput] = useState('');
  const [formHelp, setFormHelp] = useState('');
  const [formInvalid, setFormInvalid] = useState(false);

  const handleQuickStart = (e) => {
    e.preventDefault();
    const digits = mobileInput.replace(/\D/g, '');
    if (digits.length < 9) {
      setFormInvalid(true);
      setFormHelp('Enter a valid UK mobile number such as 7700 900123.');
      document.getElementById('jdQuickMobile')?.focus();
      return;
    }
    setFormInvalid(false);
    setFormHelp('Number format checked (+44 ' + digits + '). SMS onboarding is disabled in this static preview.');
    setMobileInput('');
  };

  return (
    <section className="lw-band-well" aria-labelledby="claimHeading">
      <div className="lw-container lw-join-grid">
        <div>
          <h2 id="claimHeading" className="lw-join-title">
            Claim your UK trade business profile
          </h2>
          <span className="lw-join-sub">
            Enter your trading mobile to check eligibility and onboarding steps.
          </span>
        </div>
        <form
          id="tradeJoinForm"
          className="lw-join-form-col"
          data-endpoint=""
          onSubmit={handleQuickStart}
          noValidate
        >
          <div className="lw-join-form">
            <label htmlFor="jdQuickMobile" className="visually-hidden">
              UK mobile number
            </label>
            <div className="lw-phone-field">
              <span className="lw-phone-prefix">+44</span>
              <input
                id="jdQuickMobile"
                name="jdQuickMobile"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                maxLength={12}
                aria-invalid={formInvalid}
                aria-describedby="quickMobileHelp"
                value={mobileInput}
                onChange={(e) => setMobileInput(e.target.value)}
                placeholder="7700 900123"
              />
            </div>
            <button type="submit" className="lw-btn lw-btn-outline">
              Check Mobile Eligibility
            </button>
          </div>
          <p
            id="quickMobileHelp"
            className={`lw-form-help ${formInvalid ? 'is-error' : ''}`}
            aria-live="polite"
          >
            {formHelp}
          </p>
        </form>
      </div>
    </section>
  );
}
