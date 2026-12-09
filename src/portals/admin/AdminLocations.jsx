import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EditIcon, PinIcon, PlusIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { Banner, Dialog, EmptyState, Field, PageHead, Panel, SkeletonRows, Switch, useLoad } from '../../portal/ui';
import { outwardCode } from '../../utils/validators';

const blank = { original: null, city: '', tag: '', lat: '', lng: '' };

export default function AdminLocations() {
  const { t } = useTranslation();
  const { rawState: s, adminUpdate, showToast } = useMarketplace();
  const loading = useLoad('admin-locations');
  const [edit, setEdit] = useState(null);
  const [errors, setErrors] = useState({});
  const [undo, setUndo] = useState(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Count records whose postcode district appears in the location's tag (e.g. "SW1A / NW1")
  const districts = (loc) => [loc.city.split(',')[1]?.trim(), ...loc.tag.split('/').map((x) => x.trim())].filter(Boolean).map((x) => x.toUpperCase());
  const counts = (loc) => {
    const d = districts(loc);
    return {
      traders: s.traders.filter((tr) => (tr.postcodes || []).some((p) => d.includes(outwardCode(p)))).length,
      jobs: s.jobs.filter((j) => d.includes(outwardCode(j.postcode))).length,
    };
  };

  const setActive = (loc, active) => {
    if (!active && s.ukLocations.filter((l) => l.active !== false).length <= 1) {
      showToast('Keep at least one active city.');
      return;
    }
    adminUpdate({ ukLocations: s.ukLocations.map((l) => (l.city === loc.city ? { ...l, active } : l)) }, active ? 'Activated city' : 'Deactivated city', loc.city);
    if (!active) {
      clearTimeout(timer.current);
      setUndo(loc);
      timer.current = setTimeout(() => setUndo(null), 8000);
    } else setUndo(null);
  };

  const save = () => {
    const e = {};
    const city = edit.city.trim();
    const lat = Number(edit.lat);
    const lng = Number(edit.lng);
    if (!/^[A-Za-z .'-]+,\s*[A-Z]{1,2}\d[A-Z\d]?$/i.test(city)) e.city = 'Use "City, District", like Leeds, LS1.';
    else if (s.ukLocations.some((l) => l.city !== edit.original && l.city.toLowerCase() === city.toLowerCase())) e.city = 'This city is already listed.';
    if (!edit.tag.trim()) e.tag = 'List the postcode districts it covers, like LS1 / LS6.';
    if (!(lat >= 49.8 && lat <= 60.9)) e.lat = 'UK latitudes run from 49.8 to 60.9.';
    if (!(lng >= -8.7 && lng <= 1.8)) e.lng = 'UK longitudes run from -8.7 to 1.8.';
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) {
      document.getElementById(`loc-${first}`)?.focus();
      return;
    }
    const entry = { city, tag: edit.tag.trim().toUpperCase(), lat, lng };
    if (edit.original) {
      adminUpdate({ ukLocations: s.ukLocations.map((l) => (l.city === edit.original ? { ...l, ...entry } : l)) }, 'Edited city', city);
      showToast(`${city} updated`);
    } else {
      adminUpdate({ ukLocations: [...s.ukLocations, { ...entry, active: true }] }, 'Added city', city);
      showToast(`${city} added to the location switcher`);
    }
    setEdit(null);
  };

  const field = (k, label, props = {}) => (
    <Field label={label} error={errors[k]} htmlFor={`loc-${k}`} help={props.help}>
      {(a) => <input {...a} id={`loc-${k}`} className="lw-input" value={edit[k]} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} placeholder={props.placeholder} inputMode={props.inputMode} />}
    </Field>
  );

  return (
    <>
      <PageHead
        title={t('admin.locations')}
        description="Cities and postcode districts shown in the location switcher and used to centre search."
        actions={
          <button type="button" className="lw-btn lw-btn-primary" onClick={() => { setErrors({}); setEdit({ ...blank }); }}>
            <PlusIcon size={16} /> {t('admin.addCity')}
          </button>
        }
      />
      {undo && (
        <Banner tone="info" title={`${undo.city} is hidden from the location switcher`} actions={<button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setActive(undo, true)}>Undo</button>}>
          Customers already set to this city keep their saved location.
        </Banner>
      )}
      <Panel flush>
        {loading ? (
          <SkeletonRows rows={6} />
        ) : s.ukLocations.length === 0 ? (
          <EmptyState icon={PinIcon} title="No cities yet" text="Add the first operational city so customers can pick a location." />
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack ad-table-compact">
              <thead>
                <tr>
                  <th>City</th>
                  <th>Postcode districts</th>
                  <th>Coordinates</th>
                  <th className="num">Traders</th>
                  <th className="num">Jobs</th>
                  <th className="ad-col-switch">Active</th>
                  <th className="num ad-col-action">
                    <span className="visually-hidden">Edit</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {s.ukLocations.map((l) => {
                  const c = counts(l);
                  const openLoc = () => {
                    setErrors({});
                    setEdit({ original: l.city, city: l.city, tag: l.tag, lat: String(l.lat), lng: String(l.lng) });
                  };
                  return (
                    <tr key={l.city} className={l.active === false ? 'ad-row-off' : ''}>
                      <td data-label="">
                        <button type="button" className="ad-row-link" onClick={openLoc}>
                          {l.city}
                        </button>
                      </td>
                      <td data-label="Districts" className="ad-cell-group">
                        {l.tag}
                      </td>
                      <td data-label="Coordinates" className="ad-coords pt-muted">
                        {l.lat.toFixed(3)}, {l.lng.toFixed(3)}
                      </td>
                      <td data-label="Traders" className={`num ${c.traders === 0 ? 'pt-muted' : 'pt-strong'}`}>
                        {c.traders}
                      </td>
                      <td data-label="Jobs" className={`num ${c.jobs === 0 ? 'pt-muted' : 'pt-strong'}`}>
                        {c.jobs}
                      </td>
                      <td data-label="Active" className="ad-col-switch">
                        <Switch checked={l.active !== false} onChange={(v) => setActive(l, v)} label={<span className="visually-hidden">Active: {l.city}</span>} />
                      </td>
                      <td data-label="" className="num ad-col-action">
                        <button type="button" className="ad-row-action" onClick={openLoc}>
                          <EditIcon size={13} /> Edit
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Dialog
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.original ? `Edit ${edit.original}` : t('admin.addCity')}
        footer={
          <>
            <button type="button" className="lw-btn lw-btn-outline" onClick={() => setEdit(null)}>
              {t('action.cancel')}
            </button>
            <button type="button" className="lw-btn lw-btn-primary" onClick={save}>
              {t('action.save')}
            </button>
          </>
        }
      >
        {edit && (
          <div className="pt-form">
            {field('city', 'City and main district', { placeholder: 'Sheffield, S1' })}
            {field('tag', 'Postcode districts covered', { placeholder: 'S1 / S10', help: 'Separate districts with a slash.' })}
            <div className="pt-form-row">
              {field('lat', 'Latitude', { placeholder: '53.381', inputMode: 'decimal' })}
              {field('lng', 'Longitude', { placeholder: '-1.470', inputMode: 'decimal' })}
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
