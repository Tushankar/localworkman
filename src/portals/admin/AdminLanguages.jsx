import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GlobeIcon } from '../../components/Icons';
import { LANGUAGE_OPTIONS } from '../../constants/i18n';
import { useMarketplace } from '../../hooks/useMarketplace';
import { BASE_RESOURCES, RTL_CODES } from '../../i18n';
import { Badge, EmptyState, PageHead, Panel, Segmented, SkeletonRows, Switch, useLoad, useUrlState } from '../../portal/ui';
import { Pager, SearchBox, usePaged } from './adminKit';

export default function AdminLanguages() {
  const { t } = useTranslation();
  const { rawState: s, adminUpdate, showToast } = useMarketplace();
  const [lang, setLang] = useUrlState('lang', 'PL');
  const [q, setQ] = useUrlState('q', '');
  const [show, setShow] = useUrlState('show', 'all');
  const [drafts, setDrafts] = useState({});
  const loading = useLoad(`admin-lang-${lang}`);

  const enabled = s.settings.enabledLanguages || {};
  const overrides = s.settings.i18nOverrides || {};
  const langOverrides = overrides[lang] || {};

  useEffect(() => setDrafts({}), [lang]);

  const en = BASE_RESOURCES.EN.translation;
  const base = BASE_RESOURCES[lang]?.translation || {};
  const keys = useMemo(() => Object.keys(en).filter((k) => typeof en[k] === 'string'), [en]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return keys
      .map((k) => ({ key: k, source: en[k], shipped: base[k], override: langOverrides[k] }))
      .filter((r) => (show === 'missing' ? !r.shipped && !r.override : show === 'overridden' ? r.override != null : true))
      .filter((r) => !needle || r.key.toLowerCase().includes(needle) || String(r.source).toLowerCase().includes(needle) || String(r.override ?? r.shipped ?? '').toLowerCase().includes(needle));
  }, [keys, en, base, langOverrides, q, show]);
  const paged = usePaged(rows, 20);

  const missing = keys.filter((k) => !base[k] && !langOverrides[k]).length;
  const dirty = Object.keys(drafts).filter((k) => drafts[k] !== (langOverrides[k] ?? base[k] ?? ''));

  const writeOverrides = (next, label) => {
    adminUpdate({ settings: { ...s.settings, i18nOverrides: { ...overrides, [lang]: next } } }, label, lang);
  };

  const saveAll = () => {
    const next = { ...langOverrides };
    dirty.forEach((k) => {
      const v = drafts[k].trim();
      if (!v || v === base[k]) delete next[k];
      else next[k] = v;
    });
    writeOverrides(next, `Updated ${dirty.length} translation${dirty.length === 1 ? '' : 's'}`);
    setDrafts({});
    showToast(`Saved ${dirty.length} change${dirty.length === 1 ? '' : 's'}. Live for every ${lang} user now.`);
  };

  const reset = (k) => {
    const next = { ...langOverrides };
    delete next[k];
    writeOverrides(next, 'Reset translation override');
    setDrafts((d) => {
      const n = { ...d };
      delete n[k];
      return n;
    });
  };

  const toggle = (code, on) => {
    adminUpdate({ settings: { ...s.settings, enabledLanguages: { ...enabled, [code]: on } } }, on ? 'Enabled language' : 'Disabled language', code);
  };

  const langLabel = LANGUAGE_OPTIONS.find((o) => o.code === lang)?.label;

  return (
    <>
      <PageHead title={t('admin.languages')} description="Which languages users can switch to, and the words they see. Edits apply instantly, with no redeploy." />

      <Panel title="Available languages" description="Disabled languages disappear from every language switcher. English is always on." flush>
        <div className="pt-table-wrap">
          <table className="pt-table pt-table--stack">
            <thead>
              <tr>
                <th>Language</th>
                <th>Direction</th>
                <th className="num">Translated keys</th>
                <th className="num">Overrides</th>
                <th>Enabled</th>
              </tr>
            </thead>
            <tbody>
              {LANGUAGE_OPTIONS.map((o) => {
                const b = BASE_RESOURCES[o.code]?.translation || {};
                const done = keys.filter((k) => b[k] || (overrides[o.code] || {})[k]).length;
                return (
                  <tr key={o.code}>
                    <td data-label="" className="pt-strong">
                      {o.label.replace(' (RTL)', '')} <span className="pt-muted">{o.code}</span>
                    </td>
                    <td data-label="Direction">{RTL_CODES.includes(o.code) ? <Badge tone="info">Right to left</Badge> : 'Left to right'}</td>
                    <td data-label="Translated" className="num">
                      {done} of {keys.length}
                    </td>
                    <td data-label="Overrides" className="num">
                      {Object.keys(overrides[o.code] || {}).length}
                    </td>
                    <td data-label="Enabled">
                      <Switch checked={o.code === 'EN' || enabled[o.code] !== false} disabled={o.code === 'EN'} onChange={(v) => toggle(o.code, v)} label={<span className="visually-hidden">Enable {o.label}</span>} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel
        title="Translation dictionary"
        description={`Editing ${langLabel}. ${missing} key${missing === 1 ? '' : 's'} fall back to English.`}
        flush
        actions={
          <>
            <label className="visually-hidden" htmlFor="dict-lang">
              Language to edit
            </label>
            <select id="dict-lang" className="lw-select" style={{ width: 'auto' }} value={lang} onChange={(e) => setLang(e.target.value)}>
              {LANGUAGE_OPTIONS.map((o) => (
                <option key={o.code} value={o.code}>
                  {o.label}
                </option>
              ))}
            </select>
            <button type="button" className="lw-btn lw-btn-primary" disabled={!dirty.length} onClick={saveAll}>
              {dirty.length ? `Save ${dirty.length} change${dirty.length === 1 ? '' : 's'}` : t('action.save')}
            </button>
          </>
        }
        footer={null}
      >
        <div className="pt-toolbar">
          <SearchBox label="Search keys" placeholder="Key or text" value={q} onChange={setQ} />
          <div className="pt-spacer" />
          <Segmented
            label="Show"
            value={show}
            onChange={setShow}
            options={[
              { value: 'all', label: 'All' },
              { value: 'missing', label: 'Missing', count: missing },
              { value: 'overridden', label: 'Overridden', count: Object.keys(langOverrides).length },
            ]}
          />
        </div>
        {loading ? (
          <SkeletonRows rows={6} />
        ) : rows.length === 0 ? (
          <EmptyState icon={GlobeIcon} title="No keys match" text="Change the search or the filter." />
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack ad-dict">
              <thead>
                <tr>
                  <th>Key</th>
                  <th>English source</th>
                  <th>{langLabel}</th>
                  <th>
                    <span className="visually-hidden">Reset</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {paged.rows.map((r) => {
                  const value = drafts[r.key] ?? r.override ?? r.shipped ?? '';
                  return (
                    <tr key={r.key}>
                      <td data-label="" className="ad-key">
                        {r.key}
                      </td>
                      <td data-label="English">{r.source}</td>
                      <td data-label={lang}>
                        <label className="visually-hidden" htmlFor={`tr-${r.key}`}>
                          {r.key} in {langLabel}
                        </label>
                        <input
                          id={`tr-${r.key}`}
                          className="lw-input"
                          dir={RTL_CODES.includes(lang) ? 'rtl' : 'ltr'}
                          lang={lang.toLowerCase()}
                          value={value}
                          placeholder={r.source}
                          onChange={(e) => setDrafts((d) => ({ ...d, [r.key]: e.target.value }))}
                        />
                        {r.override != null && <span className="pt-help">Overridden. Shipped: {r.shipped || 'English fallback'}</span>}
                        {!r.override && !r.shipped && drafts[r.key] == null && <span className="pt-help">Missing, shows English</span>}
                      </td>
                      <td data-label="">
                        {r.override != null && (
                          <button type="button" className="lw-btn pt-btn-ghost lw-btn-sm" onClick={() => reset(r.key)}>
                            Reset
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pager {...paged} />
      </Panel>
    </>
  );
}
