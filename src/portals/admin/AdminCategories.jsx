import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EditIcon, PlusIcon, TagIcon, XIcon } from '../../components/Icons';
import { slugify } from '../../constants/categoryCatalog';
import CategoryGlyph, { GroupGlyph } from '../../components/CategoryGlyph';
import { useMarketplace } from '../../hooks/useMarketplace';
import { isCategoryLive, sortedGroups } from '../../services/categoryService';
import { downloadCSV } from '../../utils/exporters';
import { Banner, ConfirmDialog, Dialog, EmptyState, Field, PageHead, Panel, SkeletonRows, Switch, Tabs, useLoad, useUrlState } from '../../portal/ui';
import { ExportButtons, Pager, SearchBox, usePaged } from './adminKit';

const blankCat = (groupId) => ({ id: null, name: '', slug: '', slugTouched: false, groupId, icon: '', sort: '', featured: false, homeLabel: '', homeSort: '', subServices: [] });
const blankGroup = { id: null, name: '', sort: '' };

export default function AdminCategories() {
  const { t } = useTranslation();
  const { rawState: s, adminUpdate, showToast } = useMarketplace();
  const loading = useLoad('admin-categories');
  const [q, setQ] = useUrlState('q', '');
  const [groupFilter, setGroupFilter] = useUrlState('group', 'all');
  const [filter, setFilter] = useUrlState('filter', 'all');
  const [edit, setEdit] = useState(null);
  const [editGroup, setEditGroup] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [subDraft, setSubDraft] = useState('');
  const [errors, setErrors] = useState({});
  const [undo, setUndo] = useState(null);
  const undoTimer = useRef(null);

  useEffect(() => () => clearTimeout(undoTimer.current), []);

  const groups = useMemo(() => sortedGroups(s), [s]);
  const groupName = (id) => groups.find((g) => g.id === id)?.name || 'No group';
  const traderCount = (id) => s.traders.filter((tr) => (tr.categoryIds || []).includes(id)).length;

  const tests = {
    live: (c) => isCategoryLive(s, c),
    hidden: (c) => !isCategoryLive(s, c),
    home: (c) => c.featured && isCategoryLive(s, c),
    empty: (c) => isCategoryLive(s, c) && traderCount(c.id) === 0,
  };

  const inGroup = useMemo(() => s.categories.filter((c) => groupFilter === 'all' || c.groupId === groupFilter), [s.categories, groupFilter]);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    const groupRank = new Map(groups.map((g, i) => [g.id, i]));
    return inGroup
      .filter((c) => filter === 'all' || tests[filter](c))
      .filter((c) => !term || [c.name, c.slug, ...(c.subServices || [])].join(' ').toLowerCase().includes(term))
      .sort((a, b) => (groupRank.get(a.groupId) ?? 999) - (groupRank.get(b.groupId) ?? 999) || (a.sort ?? 999) - (b.sort ?? 999) || a.name.localeCompare(b.name));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inGroup, filter, q, groups, s]);
  const paged = usePaged(list, 25);

  // ---------- category actions ----------

  const patchCategory = (id, fields, action, target) =>
    adminUpdate({ categories: s.categories.map((c) => (c.id === id ? { ...c, ...fields } : c)) }, action, target);

  const setActive = (cat, active) => {
    patchCategory(cat.id, { active }, active ? 'Activated category' : 'Deactivated category', cat.name);
    clearTimeout(undoTimer.current);
    if (!active) {
      setUndo(cat);
      undoTimer.current = setTimeout(() => setUndo(null), 8000);
    } else setUndo(null);
  };

  // New homepage entries go to the end of the grid unless admin sets a position
  const nextHomeSort = () => Math.max(0, ...s.categories.filter((c) => c.featured).map((c) => c.homeSort || 0)) + 10;
  const setFeatured = (cat, featured) =>
    patchCategory(cat.id, { featured, homeSort: featured ? cat.homeSort ?? nextHomeSort() : cat.homeSort }, featured ? 'Added category to homepage' : 'Removed category from homepage', cat.name);
  const homeCount = s.categories.filter((c) => c.featured && isCategoryLive(s, c)).length;

  const openEdit = (c) => {
    setErrors({});
    setSubDraft('');
    setEdit(
      c
        ? { id: c.id, name: c.name, slug: c.slug || slugify(c.name), slugTouched: true, groupId: c.groupId || groups[0]?.id, icon: c.icon || '', sort: c.sort ?? '', featured: !!c.featured, homeLabel: c.homeLabel || '', homeSort: c.homeSort ?? '', subServices: [...(c.subServices || [])] }
        : blankCat(groupFilter !== 'all' ? groupFilter : groups[0]?.id)
    );
  };

  const save = () => {
    const e = {};
    const name = edit.name.trim();
    const slug = slugify(edit.slug || name);
    if (name.length < 3) e.name = 'Give the category a name customers will search for.';
    else if (s.categories.some((c) => c.id !== edit.id && c.name.toLowerCase() === name.toLowerCase())) e.name = 'A category with this name already exists.';
    if (!slug) e.slug = 'Use letters or numbers for the web address.';
    else if (s.categories.some((c) => c.id !== edit.id && (c.slug || slugify(c.name)) === slug)) e.slug = `/${slug} is already used by another category.`;
    if (!groups.some((g) => g.id === edit.groupId)) e.groupId = 'Choose a group.';
    if (!edit.subServices.length) e.sub = 'Add at least one sub-service.';
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(e.name ? 'cat-name' : e.slug ? 'cat-slug' : e.groupId ? 'cat-group' : 'cat-sub')?.focus();
      return;
    }
    const siblings = s.categories.filter((c) => c.groupId === edit.groupId && c.id !== edit.id);
    const sort = edit.sort === '' ? Math.max(0, ...siblings.map((c) => c.sort || 0)) + 10 : Number(edit.sort) || 0;
    const homeSort = !edit.featured ? (edit.homeSort === '' ? null : Number(edit.homeSort)) : edit.homeSort === '' ? nextHomeSort() : Number(edit.homeSort) || 0;
    const entry = { name, slug, groupId: edit.groupId, icon: edit.icon.trim().slice(0, 24), sort, featured: edit.featured, homeLabel: edit.homeLabel.trim().slice(0, 24), homeSort, subServices: edit.subServices };

    if (edit.id) {
      const prev = s.categories.find((c) => c.id === edit.id);
      // Keep traders' stored primary-trade label in step with a rename
      const traders =
        prev && prev.name !== name ? s.traders.map((tr) => (tr.categoryIds?.[0] === edit.id ? { ...tr, category: name } : tr)) : s.traders;
      adminUpdate({ categories: s.categories.map((c) => (c.id === edit.id ? { ...c, ...entry } : c)), traders }, 'Edited category', name);
      showToast(`${name} updated`);
    } else {
      const id = `cat-${slug.slice(0, 24)}-${Date.now().toString(36).slice(-4)}`;
      adminUpdate({ categories: [...s.categories, { ...entry, id, active: true }] }, 'Added category', name);
      showToast(`${name} added`);
    }
    setEdit(null);
  };

  const remove = (cat) => {
    adminUpdate({ categories: s.categories.filter((c) => c.id !== cat.id) }, 'Deleted category', cat.name);
    showToast(`${cat.name} deleted`);
    setConfirmDelete(null);
    setEdit(null);
  };

  const addSub = () => {
    const v = subDraft.trim();
    if (!v) return;
    if (!edit.subServices.some((x) => x.toLowerCase() === v.toLowerCase())) setEdit({ ...edit, subServices: [...edit.subServices, v] });
    setSubDraft('');
    setErrors((p) => ({ ...p, sub: undefined }));
  };

  // ---------- group actions ----------

  const setGroupActive = (g, active) =>
    adminUpdate({ categoryGroups: s.categoryGroups.map((x) => (x.id === g.id ? { ...x, active } : x)) }, active ? 'Activated category group' : 'Deactivated category group', g.name);

  const saveGroup = () => {
    const name = editGroup.name.trim();
    if (name.length < 3) return setErrors({ groupName: 'Give the group a name.' });
    if (s.categoryGroups.some((g) => g.id !== editGroup.id && g.name.toLowerCase() === name.toLowerCase())) return setErrors({ groupName: 'A group with this name already exists.' });
    const sort = editGroup.sort === '' ? Math.max(0, ...s.categoryGroups.map((g) => g.sort || 0)) + 10 : Number(editGroup.sort) || 0;
    if (editGroup.id) {
      adminUpdate({ categoryGroups: s.categoryGroups.map((g) => (g.id === editGroup.id ? { ...g, name, sort } : g)) }, 'Edited category group', name);
    } else {
      const id = `grp-${slugify(name).slice(0, 20)}-${Date.now().toString(36).slice(-4)}`;
      adminUpdate({ categoryGroups: [...s.categoryGroups, { id, name, sort, active: true, icon: '' }] }, 'Added category group', name);
    }
    showToast(`${name} saved`);
    setEditGroup(null);
  };

  const exportCsv = () =>
    downloadCSV(
      list,
      [
        { label: 'ID', value: (c) => c.id },
        { label: 'Category', value: (c) => c.name },
        { label: 'Slug', value: (c) => c.slug || '' },
        { label: 'Group', value: (c) => groupName(c.groupId) },
        { label: 'Sub-services', value: (c) => (c.subServices || []).join('; ') },
        { label: 'Traders', value: (c) => traderCount(c.id) },
        { label: 'Homepage', value: (c) => (c.featured ? 'yes' : 'no') },
        { label: 'Live', value: (c) => (isCategoryLive(s, c) ? 'yes' : 'no') },
      ],
      'categories.csv'
    );

  const editingCat = edit?.id ? s.categories.find((c) => c.id === edit.id) : null;
  const editingCount = editingCat ? traderCount(editingCat.id) : 0;

  return (
    <>
      <PageHead
        title={t('admin.categories')}
        description={`The taxonomy customers search and traders list under: groups, categories and sub-services. Changes go live straight away. ${homeCount} categories show in the homepage icon grid.`}
        actions={
          <>
            <ExportButtons onCsv={exportCsv} />
            <button type="button" className="lw-btn lw-btn-primary" onClick={() => openEdit(null)}>
              <PlusIcon size={16} /> {t('admin.addCategory')}
            </button>
          </>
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
          Traders keep it on their profile, but customers can no longer find or pick it.
        </Banner>
      )}

      <Panel flush>
        <div className="pt-toolbar">
          <SearchBox label="Search categories" placeholder="Search name, slug or sub-service" value={q} onChange={setQ} />
          <label className="visually-hidden" htmlFor="cat-group-filter">
            Group
          </label>
          <select id="cat-group-filter" className="lw-select pt-select-compact" value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}>
            <option value="all">All groups ({s.categories.length})</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} ({s.categories.filter((c) => c.groupId === g.id).length})
              </option>
            ))}
          </select>
          <div className="pt-spacer" />
          <span className="ad-head-count pt-num">
            {list.length} {list.length === 1 ? 'category' : 'categories'}
          </span>
        </div>
        <Tabs
          label="Filter categories"
          value={filter}
          onChange={setFilter}
          tabs={[
            { value: 'all', label: 'All', count: inGroup.length },
            { value: 'live', label: 'Live', count: inGroup.filter(tests.live).length },
            { value: 'home', label: 'Homepage', count: inGroup.filter(tests.home).length },
            { value: 'empty', label: 'No traders', count: inGroup.filter(tests.empty).length },
            { value: 'hidden', label: 'Hidden', count: inGroup.filter(tests.hidden).length },
          ]}
        />
        {loading ? (
          <SkeletonRows rows={6} />
        ) : list.length === 0 ? (
          <EmptyState
            icon={TagIcon}
            title={s.categories.length ? 'No categories match' : 'No categories yet'}
            text={s.categories.length ? 'Nothing fits this search and filter.' : 'Add the first category so traders can list and customers can search.'}
            action={
              s.categories.length ? (
                <button type="button" className="lw-btn lw-btn-outline" onClick={() => { setQ(''); setFilter('all'); setGroupFilter('all'); }}>
                  Clear filters
                </button>
              ) : null
            }
          />
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack ad-table-compact">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Group</th>
                  <th>Sub-services</th>
                  <th className="num">Traders</th>
                  <th className="ad-col-switch">Homepage</th>
                  <th className="ad-col-switch">Active</th>
                  <th className="num ad-col-action">
                    <span className="visually-hidden">Edit</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {paged.rows.map((c) => {
                  const groupOff = groups.find((g) => g.id === c.groupId)?.active === false;
                  const subs = c.subServices || [];
                  const count = traderCount(c.id);
                  return (
                    <tr key={c.id} className={isCategoryLive(s, c) ? '' : 'ad-row-off'}>
                      <td data-label="">
                        <div className="pt-cell-title">
                          <button type="button" className="ad-row-link lw-has-glyph" onClick={() => openEdit(c)}>
                            <CategoryGlyph name={c.name} groupIcon={groups.find((g) => g.id === c.groupId)?.icon} size={15} />
                            {c.name}
                          </button>
                          <span>/{c.slug || slugify(c.name)}</span>
                        </div>
                      </td>
                      <td data-label="Group" className="ad-cell-group">
                        {groupName(c.groupId)}
                        {groupOff && <span className="pt-muted pt-small"> (hidden)</span>}
                      </td>
                      <td data-label="Sub-services">
                        <span className="ad-sublist" title={subs.join(', ')}>
                          {subs.slice(0, 3).join(' · ')}
                          {subs.length > 3 && <span className="pt-muted"> +{subs.length - 3}</span>}
                        </span>
                      </td>
                      <td data-label="Traders" className={`num ${count === 0 ? 'pt-muted' : 'pt-strong'}`}>
                        {count}
                      </td>
                      <td data-label="Homepage" className="ad-col-switch">
                        <Switch checked={!!c.featured} onChange={(v) => setFeatured(c, v)} label={<span className="visually-hidden">Show {c.name} on the homepage</span>} />
                      </td>
                      <td data-label="Active" className="ad-col-switch">
                        <Switch checked={c.active !== false} onChange={(v) => setActive(c, v)} label={<span className="visually-hidden">Active: {c.name}</span>} />
                      </td>
                      <td data-label="" className="num ad-col-action">
                        <button type="button" className="ad-row-action" onClick={() => openEdit(c)}>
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
        <Pager {...paged} />
      </Panel>

      <Panel
        title="Groups"
        description="Top-level sections for the homepage, footer and trade pickers. Hiding a group hides every category in it."
        actions={
          <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => { setErrors({}); setEditGroup({ ...blankGroup }); }}>
            <PlusIcon size={14} /> Add group
          </button>
        }
        flush
      >
        <div className="pt-table-wrap">
          <table className="pt-table pt-table--stack ad-table-compact">
            <thead>
              <tr>
                <th>Group</th>
                <th className="num">Order</th>
                <th className="num">Categories</th>
                <th className="num">Traders</th>
                <th className="ad-col-switch">Active</th>
                <th className="num ad-col-action">
                  <span className="visually-hidden">Edit</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => {
                const cats = s.categories.filter((c) => c.groupId === g.id);
                const ids = new Set(cats.map((c) => c.id));
                const traders = s.traders.filter((tr) => (tr.categoryIds || []).some((id) => ids.has(id))).length;
                return (
                  <tr key={g.id} className={g.active === false ? 'ad-row-off' : ''}>
                    <td data-label="">
                      <button type="button" className="ad-row-link lw-has-glyph" onClick={() => { setErrors({}); setEditGroup({ id: g.id, name: g.name, sort: g.sort ?? '' }); }}>
                        <GroupGlyph group={g} size={15} />
                        {g.name}
                      </button>
                    </td>
                    <td data-label="Order" className="num pt-muted">
                      {g.sort}
                    </td>
                    <td data-label="Categories" className="num">
                      <button type="button" className="pt-link" style={{ border: 0, background: "transparent", padding: 0, font: "inherit", cursor: "pointer" }} onClick={() => { setGroupFilter(g.id); setFilter('all'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                        {cats.length}
                      </button>
                    </td>
                    <td data-label="Traders" className={`num ${traders === 0 ? 'pt-muted' : 'pt-strong'}`}>
                      {traders}
                    </td>
                    <td data-label="Active" className="ad-col-switch">
                      <Switch checked={g.active !== false} onChange={(v) => setGroupActive(g, v)} label={<span className="visually-hidden">Active: {g.name}</span>} />
                    </td>
                    <td data-label="" className="num ad-col-action">
                      <button type="button" className="ad-row-action" onClick={() => { setErrors({}); setEditGroup({ id: g.id, name: g.name, sort: g.sort ?? '' }); }}>
                        <EditIcon size={13} /> Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Dialog
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? `Edit ${edit.name || 'category'}` : t('admin.addCategory')}
        footer={
          <>
            {editingCat && (
              <button
                type="button"
                className="lw-btn lw-btn-outline"
                style={{ marginInlineEnd: 'auto' }}
                disabled={editingCount > 0}
                title={editingCount > 0 ? `${editingCount} trader(s) list under this category. Hide it instead.` : undefined}
                onClick={() => setConfirmDelete(editingCat)}
              >
                Delete
              </button>
            )}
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
              {(a) => (
                <input
                  {...a}
                  className="lw-input"
                  value={edit.name}
                  onChange={(e) => setEdit({ ...edit, name: e.target.value, slug: edit.slugTouched ? edit.slug : slugify(e.target.value) })}
                  placeholder="Roofers & Guttering"
                />
              )}
            </Field>
            <div className="pt-form-row">
              <Field label="Group" error={errors.groupId} htmlFor="cat-group">
                {(a) => (
                  <select {...a} className="lw-select" value={edit.groupId || ''} onChange={(e) => setEdit({ ...edit, groupId: e.target.value })}>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                        {g.active === false ? ' (hidden)' : ''}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label="Web address" error={errors.slug} help="Used in search and SEO links." htmlFor="cat-slug">
                {(a) => (
                  <div className="pt-input-prefix">
                    <span>/</span>
                    <input {...a} className="lw-input" value={edit.slug} onChange={(e) => setEdit({ ...edit, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''), slugTouched: true })} placeholder="roofers-and-guttering" />
                  </div>
                )}
              </Field>
            </div>
            <div className="pt-form-row">
              <Field label="Order in group" optional help="Lower numbers show first. Blank puts it last." htmlFor="cat-sort">
                {(a) => <input {...a} className="lw-input" inputMode="numeric" value={edit.sort} onChange={(e) => setEdit({ ...edit, sort: e.target.value.replace(/\D/g, '').slice(0, 4) })} placeholder="10" />}
              </Field>
              <Field label="Icon key" optional help="The asset name for this category's icon, such as wrench or roof." htmlFor="cat-icon">
                {(a) => <input {...a} className="lw-input" value={edit.icon} onChange={(e) => setEdit({ ...edit, icon: e.target.value })} placeholder="roof" />}
              </Field>
            </div>
            <label className="pt-check">
              <input type="checkbox" checked={edit.featured} onChange={(e) => setEdit({ ...edit, featured: e.target.checked })} />
              <span>Show in the homepage icon grid</span>
            </label>
            {edit.featured && (
              <div className="pt-form-row">
                <Field label="Homepage label" optional help={`Short name under the icon. Blank uses “${edit.name || 'the name'}”.`} htmlFor="cat-home-label">
                  {(a) => <input {...a} className="lw-input" maxLength={24} value={edit.homeLabel} onChange={(e) => setEdit({ ...edit, homeLabel: e.target.value })} placeholder="Plumbers" />}
                </Field>
                <Field label="Homepage position" optional help="Lower numbers show first. Blank puts it last." htmlFor="cat-home-sort">
                  {(a) => <input {...a} className="lw-input" inputMode="numeric" value={edit.homeSort} onChange={(e) => setEdit({ ...edit, homeSort: e.target.value.replace(/\D/g, '').slice(0, 4) })} placeholder="10" />}
                </Field>
              </div>
            )}
            <Field label="Sub-services" error={errors.sub} help="Press Enter to add each one. Customers pick these when they ask for a quote." htmlFor="cat-sub">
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
            {editingCount > 0 && (
              <p className="pt-muted pt-small" style={{ margin: 0 }}>
                {editingCount} trader{editingCount === 1 ? '' : 's'} list under this category, so it can be hidden but not deleted.
              </p>
            )}
          </div>
        )}
      </Dialog>

      <Dialog
        open={!!editGroup}
        onClose={() => setEditGroup(null)}
        title={editGroup?.id ? `Edit ${editGroup.name || 'group'}` : 'Add group'}
        footer={
          <>
            <button type="button" className="lw-btn lw-btn-outline" onClick={() => setEditGroup(null)}>
              {t('action.cancel')}
            </button>
            <button type="button" className="lw-btn lw-btn-primary" onClick={saveGroup}>
              {t('action.save')}
            </button>
          </>
        }
      >
        {editGroup && (
          <div className="pt-form">
            <Field label="Name" error={errors.groupName} htmlFor="grp-name">
              {(a) => <input {...a} className="lw-input" value={editGroup.name} onChange={(e) => setEditGroup({ ...editGroup, name: e.target.value })} placeholder="Motoring & Garages" />}
            </Field>
            <Field label="Order" optional help="Lower numbers show first on the homepage and in pickers." htmlFor="grp-sort">
              {(a) => <input {...a} className="lw-input" inputMode="numeric" value={editGroup.sort} onChange={(e) => setEditGroup({ ...editGroup, sort: e.target.value.replace(/\D/g, '').slice(0, 4) })} placeholder="10" />}
            </Field>
          </div>
        )}
      </Dialog>

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title={`Delete ${confirmDelete?.name}?`}
        description="No trader lists under it. Past jobs keep their category name. This cannot be undone."
        confirmLabel="Delete category"
        danger
        onConfirm={() => remove(confirmDelete)}
      />
    </>
  );
}
