import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EditIcon, PlusIcon, TagIcon, XIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { Banner, Dialog, EmptyState, Field, PageHead, Panel, SkeletonRows, Switch, useLoad } from '../../portal/ui';

const blank = { id: null, name: '', icon: '', subServices: [] };

export default function AdminCategories() {
  const { t } = useTranslation();
  const { rawState: s, adminUpdate, showToast } = useMarketplace();
  const loading = useLoad('admin-categories');
  const [edit, setEdit] = useState(null);
  const [subDraft, setSubDraft] = useState('');
  const [errors, setErrors] = useState({});
  const [undo, setUndo] = useState(null);
  const undoTimer = useRef(null);

  useEffect(() => () => clearTimeout(undoTimer.current), []);

  const traderCount = (id) => s.traders.filter((tr) => (tr.categoryIds || []).includes(id)).length;

  const setActive = (cat, active) => {
    adminUpdate({ categories: s.categories.map((c) => (c.id === cat.id ? { ...c, active } : c)) }, active ? 'Activated category' : 'Deactivated category', cat.name);
    if (!active) {
      clearTimeout(undoTimer.current);
      setUndo(cat);
      undoTimer.current = setTimeout(() => setUndo(null), 8000);
    } else setUndo(null);
  };

  const save = () => {
    const e = {};
    const name = edit.name.trim();
    if (name.length < 3) e.name = 'Give the category a name customers will search for.';
    if (s.categories.some((c) => c.id !== edit.id && c.name.toLowerCase() === name.toLowerCase())) e.name = 'A category with this name already exists.';
    if (!edit.subServices.length) e.sub = 'Add at least one sub-service.';
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(e.name ? 'cat-name' : 'cat-sub')?.focus();
      return;
    }
    const entry = { ...edit, name, icon: edit.icon.trim().slice(0, 24) };
    if (edit.id) {
      adminUpdate({ categories: s.categories.map((c) => (c.id === edit.id ? { ...c, ...entry } : c)) }, 'Edited category', name);
      showToast(`${name} updated`);
    } else {
      const id = `cat-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20)}-${Date.now().toString(36).slice(-4)}`;
      adminUpdate({ categories: [...s.categories, { ...entry, id, active: true }] }, 'Added category', name);
      showToast(`${name} added`);
    }
    setEdit(null);
  };

  const addSub = () => {
    const v = subDraft.trim();
    if (!v) return;
    if (!edit.subServices.some((x) => x.toLowerCase() === v.toLowerCase())) setEdit({ ...edit, subServices: [...edit.subServices, v] });
    setSubDraft('');
    setErrors((p) => ({ ...p, sub: undefined }));
  };

  return (
    <>
      <PageHead
        title={t('admin.categories')}
        description="The trade taxonomy customers search and traders list under. Changes go live without a redeploy."
        actions={
          <button
            type="button"
            className="lw-btn lw-btn-primary"
            onClick={() => {
              setErrors({});
              setSubDraft('');
              setEdit({ ...blank });
            }}
          >
            <PlusIcon size={16} /> {t('admin.addCategory')}
          </button>
        }
      />
      {undo && (
        <Banner
          tone="info"
          title={`${undo.name} is hidden from search`}
          actions={
            <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setActive(undo, true)}>
              Undo
            </button>
          }
        >
          Existing traders keep it on their profile.
        </Banner>
      )}
      <Panel flush>
        {loading ? (
          <SkeletonRows rows={5} />
        ) : s.categories.length === 0 ? (
          <EmptyState icon={TagIcon} title="No categories yet" text="Add the first trade category so traders can list and customers can search." />
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Sub-services</th>
                  <th className="num">Traders</th>
                  <th>Active</th>
                  <th>
                    <span className="visually-hidden">Edit</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {s.categories.map((c) => (
                  <tr key={c.id} className={c.active === false ? 'ad-row-off' : ''}>
                    <td data-label="">
                      <div className="pt-cell-title">
                        <strong>{c.name}</strong>
                        <span>{c.id}</span>
                      </div>
                    </td>
                    <td data-label="Sub-services">
                      <div className="ad-chips">
                        {(c.subServices || []).map((x) => (
                          <span key={x} className="ad-chip">
                            {x}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td data-label="Traders" className="num">
                      {traderCount(c.id)}
                    </td>
                    <td data-label="Active">
                      <Switch checked={c.active !== false} onChange={(v) => setActive(c, v)} label={<span className="visually-hidden">Active: {c.name}</span>} />
                    </td>
                    <td data-label="">
                      <button
                        type="button"
                        className="lw-btn lw-btn-outline lw-btn-sm"
                        onClick={() => {
                          setErrors({});
                          setSubDraft('');
                          setEdit({ id: c.id, name: c.name, icon: /^[\w\s-]*$/.test(c.icon || '') ? c.icon || '' : '', subServices: [...(c.subServices || [])] });
                        }}
                      >
                        <EditIcon size={14} /> Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Dialog
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? `Edit ${edit.name || 'category'}` : t('admin.addCategory')}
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
            <Field label="Name" error={errors.name} htmlFor="cat-name">
              {(a) => <input {...a} className="lw-input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="Roofers & Guttering" />}
            </Field>
            <Field label="Icon key" optional help="The asset name for this category's icon, such as wrench or roof." htmlFor="cat-icon">
              {(a) => <input {...a} className="lw-input" value={edit.icon} onChange={(e) => setEdit({ ...edit, icon: e.target.value.replace(/[^\w\s-]/g, '') })} placeholder="roof" />}
            </Field>
            <Field label="Sub-services" error={errors.sub} help="Press Enter to add each one." htmlFor="cat-sub">
              {(a) => (
                <div className="pt-stack" style={{ gap: 'var(--space-xs)' }}>
                  <div className="pt-row" style={{ flexWrap: 'nowrap' }}>
                    <input
                      {...a}
                      className="lw-input"
                      value={subDraft}
                      onChange={(e) => setSubDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addSub();
                        }
                      }}
                      placeholder="Flat roof repair"
                    />
                    <button type="button" className="lw-btn lw-btn-outline" onClick={addSub}>
                      Add
                    </button>
                  </div>
                  {edit.subServices.length > 0 && (
                    <div className="ad-chips">
                      {edit.subServices.map((x) => (
                        <span key={x} className="ad-chip">
                          {x}
                          <button type="button" className="ad-chip-x" aria-label={`Remove ${x}`} onClick={() => setEdit({ ...edit, subServices: edit.subServices.filter((y) => y !== x) })}>
                            <XIcon size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Field>
          </div>
        )}
      </Dialog>
    </>
  );
}
