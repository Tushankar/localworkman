// Admin → Hierarchy (spec 4.8). Two org trees for the Super Admin: the internal
// platform team (reporting lines) and every provider enterprise (company →
// managers → engineers, hired platform providers and external workers).
// Pure CSS connectors, no chart library.

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, ChevronDown, ChevronsDownUp, ChevronsUpDown, Network } from 'lucide-react';
import { useMarketplace } from '../../hooks/useMarketplace';
import { enterpriseTree, internalTree } from '../../services/enterpriseService';
import { TEAM_ROLES } from '../../services/marketplaceService';
import { KYC_TONE, SUB_TONE } from '../../constants/statusTones';
import { formatGBP } from '../../utils/formatters';
import { Badge, EmptyState, ErrorState, PageHead, Panel, SkeletonRows, Tabs, useLoad, useUrlState } from '../../portal/ui';
import { SearchBox, useSubLabel } from './adminKit';
import '../../styles/v2-governance.css';

const ROSTER_STATUS = {
  active: ['ok', 'On roster'],
  invited: ['info', 'Invited'],
  pending_verification: ['warn', 'Pending verification'],
  rejected: ['danger', 'Rejected'],
};
const ROSTER_KIND = { platform: 'Hired platform provider', external: 'External worker' };

const money = (n) => formatGBP(n).replace('.00', '');
const jobsText = (n) => `${n} active job${n === 1 ? '' : 's'}`;

// ---------- tree model ----------
// node: { id, kind, title, to?, sub?, tags?: [[tone, text]], meta?, rows?, children: [] }

const staffNode = (n) => ({
  id: n.id,
  kind: 'staff',
  title: n.name,
  to: '/admin/staff',
  sub: [n.role, n.department].filter(Boolean).join(' · '),
  tags: [...(n.departmentHead ? [['info', 'Dept head']] : []), n.status === 'active' ? ['ok', 'Active'] : ['warn', 'Suspended']],
  off: n.status !== 'active',
  search: `${n.name} ${n.role} ${n.department}`,
  children: (n.children || []).map(staffNode),
});

const companyNode = (c, subLabel, kycLabel) => {
  const workers = [
    { key: 'eng', title: 'Engineers', items: c.engineers.map((u) => ({ id: u.id, kind: 'person', title: u.name, sub: TEAM_ROLES.engineer, tags: u.status === 'active' ? [] : [['warn', u.status]], meta: jobsText(u.activeJobs), off: u.status !== 'active' })) },
    {
      key: 'plat',
      title: 'Hired platform providers',
      items: c.roster.filter((r) => r.kind !== 'external').map((r) => rosterNode(r)),
    },
    {
      key: 'ext',
      title: 'External workers',
      items: c.roster.filter((r) => r.kind === 'external').map((r) => rosterNode(r)),
    },
  ].filter((g) => g.items.length);

  const groups = workers.map((g) => ({ id: `${c.id}:${g.key}`, kind: 'group', title: g.title, sub: `${g.items.length} ${g.items.length === 1 ? 'person' : 'people'}`, children: g.items }));
  const managers = {
    id: `${c.id}:mgr`,
    kind: 'group',
    title: 'Managers',
    sub: `${c.managers.length} with full or admin access`,
    rows: c.managers.map((u) => ({ id: u.id, name: u.name, role: TEAM_ROLES[u.teamRole] || u.teamRole, right: u.status === 'active' ? jobsText(u.activeJobs) : u.status })),
    children: groups,
  };
  return {
    id: c.id,
    kind: 'company',
    title: c.name,
    to: `/admin/traders/${c.id}`,
    sub: c.legalName && c.legalName !== c.name ? c.legalName : 'Company account',
    tags: [[KYC_TONE[c.kyc] || 'off', kycLabel(c.kyc)], [SUB_TONE[c.subscription] || 'off', subLabel(c.subscription || 'incomplete')]],
    meta: `${money(c.plan)}/mo plan · ${c.openJobs} open job${c.openJobs === 1 ? '' : 's'}`,
    search: `${c.name} ${c.legalName || ''}`,
    root: true,
    children: [managers],
  };
};

const rosterNode = (r) => {
  const [tone, label] = ROSTER_STATUS[r.status] || ['off', r.status];
  return {
    id: r.id,
    kind: 'person',
    title: r.name || 'Unnamed worker',
    sub: ROSTER_KIND[r.kind] || 'Roster worker',
    tags: [[tone, label], ...(r.verified ? [['ok', 'Verified']] : [])],
    meta: `${money(r.rate)}/hr · ${jobsText(r.activeJobs)}`,
    off: r.status !== 'active',
  };
};

const allParentIds = (nodes, out = []) => {
  nodes.forEach((n) => {
    if (n.children?.length) {
      out.push(n.id);
      allParentIds(n.children, out);
    }
  });
  return out;
};

const countNodes = (nodes) => nodes.reduce((a, n) => a + 1 + countNodes(n.children || []), 0);

/** Keep nodes that match, or that have a matching descendant (so the path stays visible) */
const prune = (nodes, needle) =>
  nodes
    .map((n) => {
      const kids = prune(n.children || [], needle);
      const hit = (n.search || n.title).toLowerCase().includes(needle);
      if (hit) return { ...n, match: true };
      return kids.length ? { ...n, children: kids } : null;
    })
    .filter(Boolean);

// ---------- rendering ----------

function NodeCard({ node, expanded, onToggle, childId }) {
  const kids = node.children?.length || 0;
  const cls = ['gv-node', node.root && 'gv-node--root', node.kind === 'group' && 'gv-node--group', node.off && 'is-off', node.match && 'is-match'].filter(Boolean).join(' ');
  return (
    <div className={cls}>
      <div className="gv-node-head">
        {node.to ? (
          <Link className="gv-node-title" to={node.to}>
            {node.title}
          </Link>
        ) : (
          <span className="gv-node-title">{node.title}</span>
        )}
        {kids > 0 && (
          <button
            type="button"
            className="gv-toggle"
            aria-expanded={expanded}
            aria-controls={childId}
            aria-label={`${expanded ? 'Collapse' : 'Expand'} ${node.title} (${kids} below)`}
            onClick={() => onToggle(node.id)}
          >
            <ChevronDown size={12} strokeWidth={2} aria-hidden="true" />
            {!expanded && <span aria-hidden="true">{kids}</span>}
          </button>
        )}
      </div>
      {node.sub && <div className="gv-node-sub">{node.sub}</div>}
      {node.tags?.length > 0 && (
        <div className="gv-node-tags">
          {node.tags.map(([tone, text]) => (
            <Badge key={text} tone={tone}>
              {text}
            </Badge>
          ))}
        </div>
      )}
      {node.rows?.length > 0 && (
        <ul className="gv-node-rows">
          {node.rows.map((r) => (
            <li key={r.id}>
              <span>
                <b>{r.name}</b> · {r.role}
              </span>
              <span className="pt-num">{r.right}</span>
            </li>
          ))}
        </ul>
      )}
      {node.meta && <div className="gv-node-meta">{node.meta}</div>}
    </div>
  );
}

function Branch({ nodes, collapsed, onToggle, id, nested }) {
  const leaves = nested && nodes.every((n) => !n.children?.length);
  return (
    <ul className={leaves ? 'gv-col' : 'gv-row'} id={id}>
      {nodes.map((n) => {
        const open = !collapsed.has(n.id);
        const kids = n.children || [];
        const kidsLeaves = kids.length > 0 && kids.every((k) => !k.children?.length);
        const childId = `gv-kids-${n.id.replace(/[^a-z0-9-]/gi, '-')}`;
        return (
          <li key={n.id} className={open && kidsLeaves ? 'gv-has-col' : undefined}>
            <NodeCard node={n} expanded={open} onToggle={onToggle} childId={childId} />
            {open && kids.length > 0 && <Branch nodes={kids} collapsed={collapsed} onToggle={onToggle} id={childId} nested />}
          </li>
        );
      })}
    </ul>
  );
}

function Tree({ nodes, collapsed, onToggle }) {
  return (
    <div className="gv-tree">
      <Branch nodes={nodes} collapsed={collapsed} onToggle={onToggle} />
    </div>
  );
}

// ---------- page ----------

export default function AdminHierarchy() {
  const { rawState: s, t } = useMarketplace();
  const subLabel = useSubLabel();
  const [tab, setTab] = useUrlState('tab', 'internal');
  const current = tab === 'enterprise' ? 'enterprise' : 'internal';
  const [q, setQ] = useUrlState('q', '');
  const [collapsed, setCollapsed] = useState(() => new Set());
  const loading = useLoad(`hierarchy-${current}`);

  const built = useMemo(() => {
    try {
      const kycLabel = (k) => t(`admin.kyc.${k}`, k || 'Not started');
      const internal = internalTree(s).map(staffNode);
      const enterprise = enterpriseTree(s).map((c) => companyNode(c, subLabel, kycLabel));
      return { internal, enterprise, error: null };
    } catch (e) {
      return { internal: [], enterprise: [], error: e.message };
    }
  }, [s, subLabel, t]);

  const source = current === 'internal' ? built.internal : built.enterprise;
  const needle = q.trim().toLowerCase();
  // Enterprise filter matches company names only; the internal tree matches people
  const nodes = useMemo(() => {
    if (!needle) return source;
    if (current === 'enterprise') return source.filter((c) => c.search.toLowerCase().includes(needle)).map((c) => ({ ...c, match: true }));
    return prune(source, needle);
  }, [source, needle, current]);

  const onToggle = (id) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const expandAll = () => setCollapsed(new Set());
  const collapseAll = () => setCollapsed(new Set(allParentIds(nodes)));

  const stats =
    current === 'internal'
      ? `${countNodes(built.internal)} staff`
      : `${built.enterprise.length} companies · ${built.enterprise.reduce((a, c) => a + countNodes(c.children) - 1, 0)} groups and people`;

  return (
    <>
      <PageHead title="Hierarchy" description="Who reports to whom inside Local Workman, and how every provider company is staffed." />
      <div className="gv-page-tabs">
        <Tabs
          label="Hierarchy"
          value={current}
          onChange={(v) => {
            setTab(v);
            setQ('');
            setCollapsed(new Set());
          }}
          tabs={[
            { value: 'internal', label: 'Internal platform', count: countNodes(built.internal) },
            { value: 'enterprise', label: 'Provider enterprises', count: built.enterprise.length },
          ]}
        />
      </div>

      <Panel flush>
        <div className="pt-toolbar">
          <SearchBox
            label={current === 'internal' ? 'Filter staff' : 'Filter by company name'}
            placeholder={current === 'internal' ? 'Name, role or department' : 'Company name'}
            value={q}
            onChange={setQ}
          />
          <span className="pt-spacer" />
          <span className="pt-muted pt-small pt-num pt-hide-sm">{stats}</span>
          <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={expandAll} disabled={!collapsed.size}>
            <ChevronsUpDown size={14} strokeWidth={1.75} /> Expand all
          </button>
          <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={collapseAll}>
            <ChevronsDownUp size={14} strokeWidth={1.75} /> Collapse all
          </button>
        </div>

        {loading ? (
          <SkeletonRows rows={5} />
        ) : built.error ? (
          <ErrorState title="The hierarchy could not be built." text={built.error} />
        ) : source.length === 0 ? (
          <EmptyState
            icon={current === 'internal' ? Network : Building2}
            title={current === 'internal' ? 'No staff accounts' : 'No company accounts yet'}
            text={current === 'internal' ? 'Staff appear here once they are created in Staff & roles.' : 'Providers on the Company plan appear here with their teams and rosters.'}
          />
        ) : nodes.length === 0 ? (
          <EmptyState
            title="Nothing matches"
            text={current === 'internal' ? 'No staff member fits this filter.' : 'No company name fits this filter.'}
            action={
              <button type="button" className="lw-btn lw-btn-outline" onClick={() => setQ('')}>
                Clear filter
              </button>
            }
          />
        ) : (
          <div className="gv-tree-scroll" tabIndex={0} role="region" aria-label={current === 'internal' ? 'Internal platform hierarchy' : 'Provider enterprise hierarchy'}>
            {current === 'internal' ? (
              <div className="gv-forest">
                <Tree nodes={nodes} collapsed={collapsed} onToggle={onToggle} />
              </div>
            ) : (
              <div className="gv-forest">
                {nodes.map((c) => (
                  <Tree key={c.id} nodes={[c]} collapsed={collapsed} onToggle={onToggle} />
                ))}
              </div>
            )}
          </div>
        )}
      </Panel>
    </>
  );
}
