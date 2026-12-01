import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function PricingClaimForm() {
  const navigate = useNavigate();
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
    setFormHelp('');
    // Carry the number into trader sign-up so it is pre-filled there
    const national = digits.replace(/^44/, '').replace(/^0/, '');
    navigate(`/signup?role=trader&phone=${encodeURIComponent('0' + national)}`);
  };

  return (
    <section className="lw-band-well" aria-labelledby="claimHeading">
      <div className="lw-container lw-join-grid">
        <div>
          <h2 id="claimHeading" className="lw-join-title">
            Claim your UK trade business profile
          </h2>
          <span className="lw-join-sub">
            Enter your trading mobile to start your trader account.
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
              Continue to sign-up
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
