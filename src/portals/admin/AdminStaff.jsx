// Admin → Staff & roles (spec 4.8). Staff accounts with a reporting line, and
// custom roles with a Read / Write / Approve / Export matrix per admin module.

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Network, Plus, ShieldCheck, Trash2, UserCog } from 'lucide-react';
import { useMarketplace } from '../../hooks/useMarketplace';
import { ADMIN_ACTIONS, ADMIN_MODULES, SUPER_ADMIN_ROLE_ID } from '../../constants/rbac';
import { staffRolesOf } from '../../services/rbacService';
import { staffUsers } from '../../services/enterpriseService';
import { downloadCSV } from '../../utils/exporters';
import { fmtDate } from '../../utils/time';
import { useStickyColumns } from '../../portal/useStickyColumns';
import { Badge, Banner, ConfirmDialog, Dialog, EmptyState, Field, PageHead, Panel, Segmented, SkeletonRows, Tabs, useLoad, useUrlState } from '../../portal/ui';
import { ExportButtons, Pager, SearchBox, usePaged } from './adminKit';
import '../../styles/v2-governance.css';

const TEMP_PASSWORD = 'staff1234';
const roleIdOf = (u) => u.adminRoleId || SUPER_ADMIN_ROLE_ID;
const emptyPerms = () => Object.fromEntries(ADMIN_MODULES.map((m) => [m.key, { read: false, write: false, approve: false, export: false }]));
const fullPerms = () => Object.fromEntries(ADMIN_MODULES.map((m) => [m.key, { read: true, write: true, approve: true, export: true }]));

/** Everyone below `userId` in the reporting tree (so they cannot become its manager) */
const descendantsOf = (staff, userId) => {
  const out = new Set();
  const walk = (id) =>
    staff.forEach((u) => {
      if (u.reportsTo === id && !out.has(u.id) && u.id !== userId) {
        out.add(u.id);
        walk(u.id);
      }
    });
  walk(userId);
  return out;
};

function ReadOnlyNote({ children }) {
  return (
    <div className="gv-readonly">
      <Banner tone="info" title="Read-only">
        {children}
      </Banner>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Add / edit staff dialogs
// ---------------------------------------------------------------------------

function StaffDialog({ open, onClose, editing }) {
  const { rawState: s, currentUser, isSuperAdmin, createStaff, updateStaff, showToast } = useMarketplace();
  const roles = staffRolesOf(s);
  const staff = staffUsers(s);
  const isEdit = !!editing;
  const blank = () => ({
    name: '',
    email: '',
    roleId: roles.find((r) => r.id !== SUPER_ADMIN_ROLE_ID)?.id || '',
    reportsTo: currentUser?.id || '',
    departmentHead: false,
    status: 'active',
  });
  const [f, setF] = useState(blank);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [created, setCreated] = useState(null);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setServerError('');
    setCreated(null);
    setF(
      editing
        ? { name: editing.name, email: editing.email, roleId: roleIdOf(editing), reportsTo: editing.reportsTo || '', departmentHead: !!editing.departmentHead, status: editing.status }
        : blank()
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing?.id]);

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const blocked = editing ? descendantsOf(staff, editing.id) : new Set();
  const managers = staff.filter((u) => u.status === 'active' && u.id !== editing?.id && !blocked.has(u.id));
  const roleChoices = roles.filter((r) => r.id !== SUPER_ADMIN_ROLE_ID || isSuperAdmin || (editing && roleIdOf(editing) === SUPER_ADMIN_ROLE_ID));
  const self = editing?.id === currentUser?.id;

  const submit = () => {
    setServerError('');
    const e = {};
    if (!isEdit) {
      if (!f.name.trim()) e.name = 'Enter the staff member’s name.';
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) e.email = 'Enter a valid email address.';
    }
    if (!f.roleId) e.roleId = 'Choose a role.';
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) {
      document.getElementById(`stf-${first}`)?.focus();
      return;
    }
    if (isEdit) {
      const patch = { reportsTo: f.reportsTo || null, departmentHead: f.departmentHead };
      if (f.roleId !== roleIdOf(editing)) patch.roleId = f.roleId;
      if (f.status !== editing.status) patch.status = f.status;
      const res = updateStaff.silent(editing.id, patch);
      if (!res.ok) {
        setServerError(res.error || 'Could not save.');
        return;
      }
      showToast(`${editing.name} updated`);
      onClose();
      return;
    }
    const res = createStaff.silent({ name: f.name.trim(), email: f.email.trim(), roleId: f.roleId, reportsTo: f.reportsTo || undefined, departmentHead: f.departmentHead });
    if (!res.ok) {
      setServerError(res.error || 'Could not create the account.');
      return;
    }
    setCreated(res.result);
  };

  if (created) {
    return (
      <Dialog
        open={open}
        onClose={onClose}
        title="Staff account created"
        footer={
          <button type="button" className="lw-btn lw-btn-primary" onClick={onClose}>
            Done
          </button>
        }
      >
        <div className="gv-done">
          <p style={{ margin: 0 }}>
            <b>{created.name}</b> can sign in with <b>{created.email}</b> and this temporary password:
          </p>
          <span className="gv-password gv-mono">{TEMP_PASSWORD}</span>
          <p className="pt-muted pt-small" style={{ margin: 0 }}>
            They must change it at first sign-in. Share it by phone or in person, never in the same email as the address.
          </p>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${editing.name}` : 'Add staff'}
      description={isEdit ? editing.email : 'Creates a staff login with the role’s permissions.'}
      footer={
        <>
          <button type="button" className="lw-btn lw-btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="lw-btn lw-btn-primary" onClick={submit}>
            {isEdit ? 'Save changes' : 'Create account'}
          </button>
        </>
      }
    >
      <div className="pt-form">
        {!isEdit && (
          <div className="pt-form-row">
            <Field label="Full name" error={errors.name} htmlFor="stf-name">
              {(a) => <input {...a} id="stf-name" className="lw-input" autoComplete="off" value={f.name} onChange={(e) => set('name', e.target.value)} />}
            </Field>
            <Field label="Work email" error={errors.email} htmlFor="stf-email">
              {(a) => <input {...a} id="stf-email" className="lw-input" type="email" autoComplete="off" value={f.email} onChange={(e) => set('email', e.target.value)} />}
            </Field>
          </div>
        )}
        <div className="pt-form-row">
          <Field label="Role" error={errors.roleId} help={self ? 'You cannot change your own role.' : roles.find((r) => r.id === f.roleId)?.department} htmlFor="stf-roleId">
            {(a) => (
              <select {...a} id="stf-roleId" className="lw-select" value={f.roleId} disabled={self} onChange={(e) => set('roleId', e.target.value)}>
                {roleChoices.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Reports to" htmlFor="stf-reportsTo">
            {(a) => (
              <select {...a} id="stf-reportsTo" className="lw-select" value={f.reportsTo} onChange={(e) => set('reportsTo', e.target.value)}>
                {isEdit && <option value="">Nobody (top of the tree)</option>}
                {managers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>
        <label className="pt-check">
          <input type="checkbox" checked={f.departmentHead} onChange={(e) => set('departmentHead', e.target.checked)} />
          <span>Department head</span>
        </label>
        {isEdit && (
          <div className="pt-field">
            <span className="pt-label" id="stf-status-label">
              Account status
            </span>
            <Segmented
              label="Account status"
              value={f.status}
              onChange={(v) => set('status', v)}
              options={[
                { value: 'active', label: 'Active' },
                { value: 'suspended', label: 'Suspended' },
              ]}
            />
            <div className="pt-help">{self ? 'You cannot suspend yourself.' : 'Suspended staff cannot sign in or act on anything.'}</div>
          </div>
        )}
        {serverError && (
          <p className="gv-err" role="alert">
            {serverError}
          </p>
        )}
      </div>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Staff tab
// ---------------------------------------------------------------------------

function StaffTab({ canWrite, onAdd, onEdit }) {
  const { rawState: s, can } = useMarketplace();
  const loading = useLoad('admin-staff');
  const [q, setQ] = useUrlState('q', '');
  const roles = staffRolesOf(s);
  const staff = staffUsers(s);

  const all = useMemo(
    () =>
      staff.map((u) => {
        const role = roles.find((r) => r.id === roleIdOf(u));
        return { ...u, roleName: role?.name || 'Staff', department: role?.department || '', manager: staff.find((x) => x.id === u.reportsTo)?.name || '' };
      }),
    [staff, roles]
  );
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return all.filter((u) => !n || [u.name, u.email, u.roleName, u.department, u.manager].some((v) => String(v).toLowerCase().includes(n)));
  }, [all, q]);
  const paged = usePaged(list, 20);

  const exportCsv = () =>
    downloadCSV(
      list,
      [
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'roleName', label: 'Role' },
        { key: 'department', label: 'Department' },
        { key: 'manager', label: 'Reports to' },
        { label: 'Department head', value: (u) => (u.departmentHead ? 'yes' : 'no') },
        { key: 'status', label: 'Status' },
        { label: 'Joined', value: (u) => fmtDate(u.joined) },
      ],
      'staff.csv'
    );

  return (
    <>
      {!canWrite && <ReadOnlyNote>Your role can see staff accounts. Adding or editing staff needs write access to Staff & roles.</ReadOnlyNote>}
      <Panel flush>
        <div className="pt-toolbar">
          <SearchBox label="Search staff" placeholder="Name, email, role or department" value={q} onChange={setQ} />
          <span className="pt-spacer" />
          <Link to="/admin/hierarchy" className="lw-btn pt-btn-ghost lw-btn-sm">
            <Network size={14} strokeWidth={1.75} /> Hierarchy
          </Link>
          {can('staff', 'export') && <ExportButtons onCsv={exportCsv} />}
        </div>
        {loading ? (
          <SkeletonRows rows={5} />
        ) : list.length === 0 ? (
          <EmptyState
            icon={UserCog}
            title={q ? 'No staff match' : 'No staff yet'}
            text={q ? 'Nothing fits this search.' : 'Add the first staff account to share the work.'}
            action={
              q ? (
                <button type="button" className="lw-btn lw-btn-outline" onClick={() => setQ('')}>
                  Clear search
                </button>
              ) : canWrite ? (
                <button type="button" className="lw-btn lw-btn-outline" onClick={onAdd}>
                  Add staff
                </button>
              ) : null
            }
          />
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Reports to</th>
                  <th>Dept head</th>
                  <th>Status</th>
                  <th>Joined</th>
                  {canWrite && (
                    <th className="num">
                      <span className="visually-hidden">Actions</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {paged.rows.map((u) => (
                  <tr key={u.id} className={canWrite ? 'is-clickable' : undefined} onClick={canWrite ? () => onEdit(u) : undefined}>
                    <td data-label="">
                      <div className="pt-cell-title">
                        <strong>{u.name}</strong>
                        <span>{u.email}</span>
                      </div>
                    </td>
                    <td data-label="Role">
                      {roleIdOf(u) === SUPER_ADMIN_ROLE_ID ? (
                        <span className="pt-row pt-row--tight">
                          <ShieldCheck size={14} strokeWidth={1.75} aria-hidden="true" /> {u.roleName}
                        </span>
                      ) : (
                        u.roleName
                      )}
                    </td>
                    <td data-label="Department">{u.department || '—'}</td>
                    <td data-label="Reports to">{u.manager || <span className="pt-muted">—</span>}</td>
                    <td data-label="Dept head">{u.departmentHead ? <Badge tone="info">Head</Badge> : <span className="pt-muted">—</span>}</td>
                    <td data-label="Status">{u.status === 'active' ? <Badge tone="ok">Active</Badge> : <Badge tone="warn">Suspended</Badge>}</td>
                    <td data-label="Joined" className="pt-num">
                      {fmtDate(u.joined)}
                    </td>
                    {canWrite && (
                      <td data-label="" className="num">
                        <button
                          type="button"
                          className="lw-btn lw-btn-outline lw-btn-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEdit(u);
                          }}
                        >
                          Edit
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager {...paged} />
      </Panel>
    </>
  );
}

// ---------------------------------------------------------------------------
// Roles tab
// ---------------------------------------------------------------------------

function RolesTab({ canApprove }) {
  const { rawState: s, saveStaffRole, deleteStaffRole, showToast } = useMarketplace();
  const loading = useLoad('admin-roles');
  const roles = staffRolesOf(s);
  const staff = staffUsers(s);
  const [sel, setSel] = useUrlState('role', SUPER_ADMIN_ROLE_ID);
  const role = sel === 'new' ? null : roles.find((r) => r.id === sel) || roles[0];
  const isNew = sel === 'new';
  const locked = !!role?.locked || role?.id === SUPER_ADMIN_ROLE_ID;
  const members = (id) => staff.filter((u) => roleIdOf(u) === id).length;

  const fromRole = (r) => ({ name: r?.name || '', department: r?.department || '', permissions: r ? structuredClone(r.permissions || emptyPerms()) : emptyPerms() });
  const [d, setD] = useState(() => fromRole(role));
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const splitRef = useRef(null);
  useStickyColumns(splitRef, `${loading}-${sel}`);

  useEffect(() => {
    setD(fromRole(isNew ? null : role));
    setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel, role?.id, isNew, JSON.stringify(role || {})]);

  const perms = locked ? fullPerms() : d.permissions;
  const base = fromRole(isNew ? null : role);
  const dirty = !locked && JSON.stringify(d) !== JSON.stringify(base);
  const editable = canApprove && !locked;

  const toggle = (mod, action, on) =>
    setD((p) => {
      const cur = { ...(p.permissions[mod] || {}) };
      if (action === 'read' && !on) {
        cur.read = cur.write = cur.approve = cur.export = false;
      } else {
        cur[action] = on;
        if (on) cur.read = true; // anything beyond read implies read
      }
      return { ...p, permissions: { ...p.permissions, [mod]: cur } };
    });

  const toggleColumn = (action) => {
    const allOn = ADMIN_MODULES.every((m) => d.permissions[m.key]?.[action]);
    ADMIN_MODULES.forEach((m) => toggle(m.key, action, !allOn));
  };

  const save = () => {
    setError('');
    if (!d.name.trim()) {
      setError('Give the role a name.');
      document.getElementById('role-name')?.focus();
      return;
    }
    const res = saveStaffRole.silent({ id: isNew ? undefined : role.id, name: d.name, department: d.department, permissions: d.permissions });
    if (!res.ok) {
      setError(res.error || 'Could not save the role.');
      return;
    }
    showToast(isNew ? `${res.result.name} role created` : `${res.result.name} saved. Changes apply to everyone on this role straight away.`);
    if (isNew) setSel(res.result.id);
  };

  const doDelete = () => {
    const res = deleteStaffRole.silent(role.id);
    if (!res.ok) {
      setDeleteError(res.error || 'Could not delete the role.');
      return;
    }
    showToast(`${role.name} role deleted`);
    setConfirmDelete(false);
    setSel(SUPER_ADMIN_ROLE_ID);
  };

  const granted = (r) => ADMIN_MODULES.filter((m) => r.permissions?.[m.key]?.read).length;

  return (
    <>
      {!canApprove && <ReadOnlyNote>Your role can see every role’s permissions. Creating, editing or deleting roles needs approve access to Staff & roles.</ReadOnlyNote>}
      <div className="gv-split gv-split--roles" ref={splitRef}>
        <Panel
          title="Roles"
          flush
          actions={
            canApprove ? (
              <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setSel('new')}>
                <Plus size={14} strokeWidth={1.75} /> New role
              </button>
            ) : null
          }
        >
          {loading ? (
            <SkeletonRows rows={5} />
          ) : roles.length === 0 ? (
            <EmptyState title="No roles" text="Create a role to give staff access." />
          ) : (
            <div className="pt-table-wrap">
              <table className="pt-table gv-roles-list">
                <thead>
                  <tr>
                    <th>Role</th>
                    <th className="num">Staff</th>
                  </tr>
                </thead>
                <tbody>
                  {roles.map((r) => (
                    <tr key={r.id} className={`is-clickable ${!isNew && role?.id === r.id ? 'is-selected' : ''}`} onClick={() => setSel(r.id)}>
                      <td>
                        <div className="pt-cell-title">
                          <button type="button" aria-current={!isNew && role?.id === r.id ? 'true' : undefined} onClick={(e) => { e.stopPropagation(); setSel(r.id); }}>
                            {r.name}
                          </button>
                          <span>
                            {r.department} · {r.id === SUPER_ADMIN_ROLE_ID ? 'All modules' : `${granted(r)} of ${ADMIN_MODULES.length} modules`}
                          </span>
                        </div>
                      </td>
                      <td className="num pt-num">{members(r.id)}</td>
                    </tr>
                  ))}
                  {isNew && (
                    <tr className="is-selected">
                      <td colSpan={2}>
                        <div className="pt-cell-title">
                          <strong>{d.name.trim() || 'New role'}</strong>
                          <span>Not saved yet</span>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel
          title={isNew ? 'New role' : role?.name || 'Role'}
          description={locked ? 'The Super Admin role always has every permission and cannot be edited or deleted.' : 'Write, approve and export each include read. Changes apply to everyone on the role as soon as you save.'}
          flush
          footer={
            editable ? (
              <div className="pt-row" style={{ width: '100%' }}>
                {!isNew && (
                  <button
                    type="button"
                    className="lw-btn pt-btn-danger lw-btn-sm"
                    disabled={members(role.id) > 0}
                    title={members(role.id) > 0 ? 'Move everyone off this role first' : undefined}
                    onClick={() => {
                      setDeleteError('');
                      setConfirmDelete(true);
                    }}
                  >
                    <Trash2 size={14} strokeWidth={1.75} /> Delete role
                  </button>
                )}
                <span className="pt-spacer" />
                {(dirty || isNew) && (
                  <button type="button" className="lw-btn lw-btn-outline" onClick={() => (isNew ? setSel(SUPER_ADMIN_ROLE_ID) : setD(base))}>
                    {isNew ? 'Cancel' : 'Discard'}
                  </button>
                )}
                <button type="button" className="lw-btn lw-btn-primary" disabled={!dirty && !isNew} onClick={save}>
                  {isNew ? 'Create role' : 'Save role'}
                </button>
              </div>
            ) : null
          }
        >
          {loading ? (
            <SkeletonRows rows={6} />
          ) : (
            <>
              <div className="pt-panel-body">
                <div className="pt-form">
                  {locked && (
                    <p className="pt-row pt-row--tight pt-muted pt-small" style={{ margin: 0 }}>
                      <Lock size={14} strokeWidth={1.75} aria-hidden="true" /> Locked role
                    </p>
                  )}
                  <div className="pt-form-row">
                    <Field label="Role name" htmlFor="role-name">
                      {(a) => <input {...a} id="role-name" className="lw-input" value={locked ? role.name : d.name} disabled={!editable} onChange={(e) => setD((p) => ({ ...p, name: e.target.value }))} />}
                    </Field>
                    <Field label="Department" htmlFor="role-dept">
                      {(a) => <input {...a} id="role-dept" className="lw-input" placeholder="e.g. Finance" value={locked ? role.department : d.department} disabled={!editable} onChange={(e) => setD((p) => ({ ...p, department: e.target.value }))} />}
                    </Field>
                  </div>
                  {error && (
                    <p className="gv-err" role="alert">
                      {error}
                    </p>
                  )}
                </div>
              </div>
              <div className="pt-table-wrap">
                <table className="pt-table gv-matrix">
                  <thead>
                    <tr>
                      <th>Module</th>
                      {ADMIN_ACTIONS.map((a) => (
                        <th key={a.key} className="gv-c">
                          {editable ? (
                            <button type="button" className="lw-btn pt-btn-ghost lw-btn-sm" style={{ padding: '0 4px', minHeight: 24 }} title={`Toggle ${a.label.toLowerCase()} for every module`} onClick={() => toggleColumn(a.key)}>
                              {a.label}
                            </button>
                          ) : (
                            a.label
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ADMIN_MODULES.map((m) => (
                      <tr key={m.key}>
                        <td>
                          <div className="pt-cell-title">
                            <strong>{m.label}</strong>
                            <span>{m.help}</span>
                          </div>
                        </td>
                        {ADMIN_ACTIONS.map((a) => (
                          <td key={a.key} className="gv-c">
                            <input
                              type="checkbox"
                              aria-label={`${m.label}: ${a.label}`}
                              checked={!!perms[m.key]?.[a.key]}
                              disabled={!editable}
                              onChange={(e) => toggle(m.key, a.key, e.target.checked)}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Panel>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        danger
        title={role ? `Delete the ${role.name} role?` : ''}
        description="This cannot be undone. Nobody is on this role, so no one loses access."
        confirmLabel="Delete role"
        onConfirm={doDelete}
        error={deleteError}
      />
    </>
  );
}

// ---------------------------------------------------------------------------

export default function AdminStaff() {
  const { rawState: s, can } = useMarketplace();
  const [tab, setTab] = useUrlState('tab', 'staff');
  const current = tab === 'roles' ? 'roles' : 'staff';
  const canWrite = can('staff', 'write');
  const canApprove = can('staff', 'approve');
  const [dialog, setDialog] = useState({ open: false, editing: null });

  return (
    <>
      <PageHead
        title="Staff & roles"
        description="Platform staff accounts, who they report to, and what each role can read, change, approve and export."
        actions={
          current === 'staff' && canWrite ? (
            <button type="button" className="lw-btn lw-btn-primary" onClick={() => setDialog({ open: true, editing: null })}>
              <Plus size={16} strokeWidth={1.75} /> Add staff
            </button>
          ) : null
        }
      />
      <div className="gv-page-tabs">
        <Tabs
          label="Staff and roles"
          value={current}
          onChange={setTab}
          tabs={[
            { value: 'staff', label: 'Staff', count: staffUsers(s).length },
            { value: 'roles', label: 'Roles', count: staffRolesOf(s).length },
          ]}
        />
      </div>
      {current === 'staff' ? (
        <StaffTab canWrite={canWrite} onAdd={() => setDialog({ open: true, editing: null })} onEdit={(u) => setDialog({ open: true, editing: u })} />
      ) : (
        <RolesTab canApprove={canApprove} />
      )}
      <StaffDialog open={dialog.open} editing={dialog.editing} onClose={() => setDialog({ open: false, editing: null })} />
    </>
  );
}
