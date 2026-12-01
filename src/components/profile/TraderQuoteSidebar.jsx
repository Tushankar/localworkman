import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CustomSelect from '../CustomSelect';
import { CameraIcon, SendIcon, ShieldIcon } from '../Icons';

export default function TraderQuoteSidebar({
  trader,
  defaultPostcode,
  currentUser,
  createJobRequest,
}) {
  const navigate = useNavigate();
  const [urgency, setUrgency] = useState('Standard (2 to 3 days)');
  const [postcode, setPostcode] = useState(defaultPostcode || 'London, NW1');
  const [arrivalWindow, setArrivalWindow] = useState('Tomorrow, 09:00 to 11:00');
  const [description, setDescription] = useState('');
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [quoteHelp, setQuoteHelp] = useState('');
  const [quoteInvalid, setQuoteInvalid] = useState(false);

  const handlePhotoChange = (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    setPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!postcode.trim()) {
      setQuoteInvalid(true);
      setQuoteHelp('Enter your UK postcode before submitting.');
      document.getElementById('pqPostcode')?.focus();
      return;
    }
    if (!description.trim()) {
      setQuoteInvalid(true);
      setQuoteHelp('Describe the work needed before requesting a quote.');
      document.getElementById('pqDesc')?.focus();
      return;
    }
    setQuoteInvalid(false);
    const draft = {
      traderId: trader.id,
      category: trader.category,
      description: description.trim(),
      urgency,
      preferredWindow: arrivalWindow,
      postcode: postcode.trim(),
      photos: photoPreview ? [photoPreview] : [],
    };
    if (!currentUser) {
      try {
        sessionStorage.setItem('lw_quote_draft', JSON.stringify({ ...draft, step: 1 }));
      } catch {
        // Draft is a convenience; the wizard still opens without it
      }
      navigate(`/login?next=${encodeURIComponent(`/request-quote?trader=${trader.id}`)}`);
      return;
    }
    if (currentUser.role !== 'customer') {
      setQuoteInvalid(true);
      setQuoteHelp('Quote requests need a customer account. Sign out and sign in as a customer to send one.');
      return;
    }
    const res = createJobRequest.silent(draft);
    if (!res.ok) {
      setQuoteInvalid(true);
      setQuoteHelp(res.error);
      return;
    }
    navigate(`/customer/jobs/${res.result.id}`);
  };

  return (
    <aside className="lw-card jd-quote-aside">
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', marginBottom: 'var(--space-xs)' }}>
        <ShieldIcon size={20} />
        <h2 style={{ fontSize: 'var(--text-title)', margin: 0 }}>
          Request quote from {trader.name}
        </h2>
      </div>
      <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-muted)', marginTop: 0, marginBottom: 'var(--space-md)' }}>
        Written fixed-price GBP quote with Klarna 0% APR checkout options.
      </p>
      <form
        data-endpoint=""
        onSubmit={handleSubmit}
        noValidate
        style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}
      >
        <div>
          <label htmlFor="pqUrgency" className="jd-field-label">Urgency level</label>
          <CustomSelect
            id="pqUrgency"
            name="pqUrgency"
            ariaLabel="Urgency level"
            value={urgency}
            onChange={setUrgency}
            options={[
              { value: 'Emergency (< 2 hrs)', label: 'Emergency (< 2 hrs)' },
              { value: 'Standard (2 to 3 days)', label: 'Standard (2 to 3 days)' },
              { value: 'Planned Project', label: 'Planned Project' },
            ]}
          />
        </div>
        <div>
          <label htmlFor="pqPostcode" className="jd-field-label">Your UK postcode (required)</label>
          <input
            id="pqPostcode"
            name="pqPostcode"
            type="text"
            autoComplete="postal-code"
            aria-required="true"
            aria-invalid={quoteInvalid && !postcode.trim()}
            value={postcode}
            onChange={(e) => setPostcode(e.target.value)}
            className="lw-input"
          />
        </div>
        <div>
          <label htmlFor="pqWindow" className="jd-field-label">Preferred arrival window</label>
          <CustomSelect
            id="pqWindow"
            name="pqWindow"
            ariaLabel="Preferred arrival window"
            value={arrivalWindow}
            onChange={setArrivalWindow}
            options={[
              { value: 'Tomorrow, 09:00 to 11:00', label: 'Tomorrow, 09:00 to 11:00' },
              { value: 'Tomorrow, 13:00 to 16:00', label: 'Tomorrow, 13:00 to 16:00' },
              { value: 'Weekend Flexible', label: 'Weekend Flexible' },
            ]}
          />
        </div>
        <div>
          <label htmlFor="pqDesc" className="jd-field-label">Job details (required)</label>
          <textarea
            id="pqDesc"
            name="pqDesc"
            rows={3}
            aria-required="true"
            aria-invalid={quoteInvalid && !description.trim()}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="lw-textarea"
            placeholder="Describe the scope of work needed"
          />
        </div>
        <div>
          <label htmlFor="pqPhoto" className="jd-upload-label">
            <CameraIcon size={16} />
            <span>{photoName ? `Attached: ${photoName}` : 'Attach a job photo (optional)'}</span>
          </label>
          <input
            id="pqPhoto"
            name="pqPhoto"
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            style={{ display: 'none' }}
          />
          {photoPreview && (
            <div style={{ marginTop: 'var(--space-xs)' }}>
              <img
                src={photoPreview}
                alt="Uploaded job preview"
                width={120}
                height={80}
                style={{ maxHeight: '80px', borderRadius: 'var(--radius-sm)', border: 'var(--rule-hair) solid var(--color-rule)' }}
              />
            </div>
          )}
        </div>
        <button type="submit" className="lw-btn lw-btn-primary" style={{ width: '100%' }}>
          <SendIcon size={16} />
          <span>Send Quote Request</span>
        </button>
        <p className={`lw-form-help ${quoteInvalid ? 'is-error' : ''}`} aria-live="polite" style={{ margin: 0 }}>
          {quoteHelp}
        </p>
      </form>
    </aside>
  );
}
