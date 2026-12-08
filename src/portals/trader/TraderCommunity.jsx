// Company community (spec 4.5): a Slack-style workspace per company with channels,
// direct messages, file sharing and @mentions. Full-height work screen: the page never
// scrolls, the channel list and the thread each scroll inside themselves.

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, FileText, Hash, Image as ImageIcon, Lock, Paperclip, Plus, TriangleAlert, Users, X } from 'lucide-react';
import { useMarketplace } from '../../hooks/useMarketplace';
import { channelsFor, channelUnread, communityMembers, rosterFor, workspacesFor } from '../../services/enterpriseService';
import { findUser, hasTraderPermission, TEAM_ROLES, teamRoleOf } from '../../services/marketplaceService';
import { fmtTime } from '../../utils/time';
import { Avatar, Dialog, EmptyState, ErrorState, Field, PageHead, Panel, SkeletonRows, Spinner, useLoad } from '../../portal/ui';
import { downscaleImage } from './common';
import '../../styles/trader-room.css';
import '../../styles/v2-workforce.css';

const MAX_FILES = 6;

const formatSize = (b) => {
  const n = Number(b) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1048576) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1048576).toFixed(1)} MB`;
};

const dayKey = (iso) => new Date(iso).toDateString();
const dayLabel = (iso) => {
  const d = new Date(iso);
  const today = new Date();
  const y = new Date();
  y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', ...(d.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}) });
};

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Who someone is in this workspace: their team role, or roster */
function memberRole(state, companyId, user) {
  if (user.traderId === companyId) return TEAM_ROLES[teamRoleOf(user)] || 'Team';
  const link = rosterFor(state, companyId).find((r) => r.workerUserId === user.id);
  return link?.kind === 'external' ? 'External worker' : 'Roster';
}

export default function TraderCommunity() {
  const { t } = useTranslation();
  const { rawState, currentUser, markChannelRead, openDirectThread, showToast } = useMarketplace();
  const [params, setParams] = useSearchParams();
  const loading = useLoad('trader-community');
  const [newOpen, setNewOpen] = useState(false);
  const c = params.get('c') || '';
  const w = params.get('w') || '';

  const setNav = (patch) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
        return p;
      },
      { replace: true }
    );

  const spaces = useMemo(() => workspacesFor(rawState, currentUser), [rawState, currentUser]);
  const requested = c ? (rawState.companyChannels || []).find((x) => x.id === c) : null;
  // A channel link (from a notification) picks its own workspace
  const companyId =
    (requested && spaces.some((s) => s.id === requested.companyId) ? requested.companyId : null) || (spaces.some((s) => s.id === w) ? w : spaces[0]?.id) || null;
  const company = spaces.find((s) => s.id === companyId) || null;

  const all = useMemo(() => (companyId ? channelsFor(rawState, currentUser, companyId) : []), [rawState, currentUser, companyId]);
  const members = useMemo(() => (companyId ? communityMembers(rawState, companyId) : []), [rawState, companyId]);
  const channels = all.filter((x) => x.kind === 'channel').sort((a, b) => a.channelName.localeCompare(b.channelName));
  const lastAt = (ch) => ch.messages[ch.messages.length - 1]?.timestamp || ch.createdAt;
  const dms = all.filter((x) => x.kind === 'dm').sort((a, b) => new Date(lastAt(b)) - new Date(lastAt(a)));
  const active = c ? all.find((x) => x.id === c) || null : null;
  const isManager = !!companyId && currentUser.traderId === companyId && hasTraderPermission(currentUser, 'team');
  const dmPartner = (ch) => findUser(rawState, ch.members.find((id) => id !== currentUser.id));

  // Open the first channel on wide screens; phones start on the list
  const firstId = channels[0]?.id || dms[0]?.id;
  useEffect(() => {
    if (!c && firstId && window.matchMedia('(min-width: 60.01rem)').matches) setNav({ c: firstId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c, firstId]);

  // Read receipts: on open, and whenever new messages arrive while it is open
  const unread = active ? channelUnread(active, currentUser.id) : 0;
  useEffect(() => {
    if (active && unread > 0) markChannelRead.silent(active.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id, unread]);

  const message = (user) => {
    const res = openDirectThread.silent(companyId, user.id);
    if (res.ok) setNav({ c: res.result.id, w: companyId });
    else showToast(res.error);
  };

  if (!loading && spaces.length === 0) {
    return (
      <div className="tp">
        <PageHead title={t('nav.community', 'Community')} />
        <Panel>
          <EmptyState
            title="No company workspace yet"
            text="Community workspaces belong to company accounts. You get access when a company adds you to its roster."
            action={
              <Link to="/trader/company-work" className="lw-btn lw-btn-outline">
                Company work
              </Link>
            }
          />
        </Panel>
      </div>
    );
  }

  const item = (ch) => {
    const n = channelUnread(ch, currentUser.id);
    const partner = ch.kind === 'dm' ? dmPartner(ch) : null;
    const label = ch.kind === 'dm' ? partner?.name || 'Former member' : ch.channelName;
    return (
      <li key={ch.id}>
        <button type="button" className={`cm-item${n ? ' is-unread' : ''}`} aria-current={ch.id === c ? 'true' : undefined} onClick={() => setNav({ c: ch.id, w: companyId })}>
          {ch.kind === 'dm' ? <Avatar name={label} /> : <Hash size={15} aria-hidden="true" />}
          <span className="cm-item-name">{label}</span>
          {n > 0 && (
            <span className="tu-unread">
              {n}
              <span className="visually-hidden"> unread</span>
            </span>
          )}
        </button>
      </li>
    );
  };

  return (
    <div className="tp cm-page">
      <section className={`pt-panel cm-shell${c ? ' has-active' : ''}`} aria-label="Company community">
        <div className="cm-side">
          <div className="cm-side-head">
            <div className="cm-side-title">
              <h1>{t('nav.community', 'Community')}</h1>
            </div>
            {spaces.length > 1 ? (
              <>
                <label htmlFor="cm-space" className="visually-hidden">
                  Workspace
                </label>
                <select id="cm-space" className="lw-select" value={companyId || ''} onChange={(e) => setNav({ w: e.target.value, c: '' })}>
                  {spaces.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              company && <span className="tu-small tu-faint">{company.name}</span>
            )}
          </div>
          <div className="cm-side-scroll">
            {loading ? (
              <SkeletonRows rows={5} />
            ) : (
              <>
                <div className="cm-group">
                  <div className="cm-group-head">
                    <span>Channels</span>
                    {isManager && (
                      <button type="button" className="cm-mini" aria-label="New channel" title="New channel" onClick={() => setNewOpen(true)}>
                        <Plus size={14} />
                      </button>
                    )}
                  </div>
                  {channels.length ? (
                    <ul className="cm-list">{channels.map(item)}</ul>
                  ) : (
                    <p className="wf-note" style={{ padding: '2px 14px' }}>
                      No channels yet.
                    </p>
                  )}
                </div>
                <div className="cm-group">
                  <div className="cm-group-head">
                    <span>Direct messages</span>
                  </div>
                  {dms.length ? (
                    <ul className="cm-list">{dms.map(item)}</ul>
                  ) : (
                    <p className="wf-note" style={{ padding: '2px 14px' }}>
                      None yet. Message someone below.
                    </p>
                  )}
                </div>
                <div className="cm-group">
                  <div className="cm-group-head">
                    <span>Members ({members.length})</span>
                  </div>
                  <ul className="cm-list">
                    {members.map((u) => (
                      <li key={u.id} className="cm-member">
                        <Avatar name={u.name} />
                        <span className="cm-member-main">
                          <strong>
                            {u.name}
                            {u.id === currentUser.id ? ' (you)' : ''}
                          </strong>
                          <span>{memberRole(rawState, companyId, u)}</span>
                        </span>
                        {u.id !== currentUser.id && (
                          <button type="button" className="lw-btn tu-btn-quiet lw-btn-sm" onClick={() => message(u)}>
                            Message<span className="visually-hidden"> {u.name}</span>
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="cm-thread">
          {loading ? (
            <SkeletonRows rows={5} />
          ) : active ? (
            <Thread key={active.id} channel={active} members={members} companyId={companyId} partner={active.kind === 'dm' ? dmPartner(active) : null} onBack={() => setNav({ c: '' })} />
          ) : c ? (
            <ErrorState
              title="This conversation is not available"
              text="It may have been removed, or you are no longer in this workspace."
              action={
                <button type="button" className="lw-btn lw-btn-outline" onClick={() => setNav({ c: '' })}>
                  Back to channels
                </button>
              }
            />
          ) : (
            <EmptyState
              title={all.length ? 'Choose a channel' : 'No channels yet'}
              text={all.length ? 'Pick a channel or a direct message on the left.' : isManager ? 'Create the first channel for announcements or field support.' : 'Your company has not set up any channels yet.'}
              action={
                !all.length &&
                isManager && (
                  <button type="button" className="lw-btn lw-btn-outline" onClick={() => setNewOpen(true)}>
                    New channel
                  </button>
                )
              }
            />
          )}
        </div>
      </section>

      <NewChannelDialog open={newOpen} companyId={companyId} onClose={() => setNewOpen(false)} onCreated={(ch) => setNav({ c: ch.id, w: companyId })} />
    </div>
  );
}

// ---------- thread ----------

function Thread({ channel, members, companyId, partner, onBack }) {
  const { rawState, currentUser } = useMarketplace();
  const listRef = useRef(null);
  const count = channel.messages.length;

  useLayoutEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count]);

  // Highlight @Full Name for anyone in the workspace
  const mentionRe = useMemo(() => {
    const names = members.map((u) => u.name).sort((a, b) => b.length - a.length);
    return names.length ? new RegExp(`(@(?:${names.map(escapeRe).join('|')}))`, 'gi') : null;
  }, [members]);

  const renderText = (text) => {
    if (!mentionRe || !text.includes('@')) return text;
    return text.split(mentionRe).map((part, i) =>
      i % 2 === 1 ? (
        <span key={i} className={`cm-mention${part.slice(1).toLowerCase() === currentUser.name.toLowerCase() ? ' is-me' : ''}`}>
          {part}
        </span>
      ) : (
        part
      )
    );
  };

  const isDm = channel.kind === 'dm';
  const title = isDm ? partner?.name || 'Former member' : channel.channelName;

  let prev = null;
  return (
    <>
      <div className="cm-head">
        <button type="button" className="pt-iconbtn cm-back" aria-label="Back to channels" onClick={onBack}>
          <ChevronLeft size={18} />
        </button>
        {isDm && <Avatar name={title} />}
        <div className="cm-head-main">
          <h2>
            {!isDm && <Hash size={16} aria-hidden="true" />}
            <span>{title}</span>
          </h2>
          <span>{isDm ? `Direct message${partner ? `, ${memberRole(rawState, companyId, partner)}` : ''}` : channel.topic || 'No topic set'}</span>
        </div>
        <span className="cm-head-end">
          <Users size={14} aria-hidden="true" />
          <span>
            {isDm ? 2 : members.length}
            <span className="cm-hide-sm"> members</span>
          </span>
        </span>
      </div>

      <div className="cm-msgs" ref={listRef} role="log" aria-label={`Messages in ${isDm ? title : `#${title}`}`}>
        {count === 0 ? (
          <EmptyState title={isDm ? `This is the start of your messages with ${title}` : `No messages in #${title} yet`} text="Say hello, share a site photo or @mention a colleague." />
        ) : (
          channel.messages.map((m) => {
            const sender = findUser(rawState, m.senderId);
            const name = sender?.name || 'Former member';
            const newDay = !prev || dayKey(prev.timestamp) !== dayKey(m.timestamp);
            const cont = !newDay && prev.senderId === m.senderId && new Date(m.timestamp) - new Date(prev.timestamp) < 5 * 60000;
            prev = m;
            return (
              <Fragment key={m.id}>
                {newDay && (
                  <div className="cm-day" role="separator">
                    {dayLabel(m.timestamp)}
                  </div>
                )}
                <article className={`cm-msg${cont ? ' is-cont' : ''}`} aria-label={`${name}, ${fmtTime(m.timestamp)}`}>
                  {cont ? <span aria-hidden="true" /> : <Avatar name={name} />}
                  <div style={{ minWidth: 0 }}>
                    {!cont && (
                      <div className="cm-msg-top">
                        <strong>{name}</strong>
                        <time dateTime={m.timestamp}>{fmtTime(m.timestamp)}</time>
                      </div>
                    )}
                    {m.text && <p className="cm-msg-text">{renderText(m.text)}</p>}
                    {m.files?.length > 0 && (
                      <div className="cm-files">
                        {m.files.map((f, i) =>
                          f.dataUrl && String(f.type || 'image/').startsWith('image/') ? (
                            <a key={i} className="cm-thumb" href={f.dataUrl} target="_blank" rel="noreferrer" aria-label={`Open ${f.name}`}>
                              <img src={f.dataUrl} alt={f.name} loading="lazy" />
                            </a>
                          ) : (
                            <span key={i} className="cm-filechip">
                              {String(f.type).startsWith('image/') ? <ImageIcon size={16} aria-hidden="true" /> : <FileText size={16} aria-hidden="true" />}
                              <span>{f.name}</span>
                              {f.size > 0 && <small>{formatSize(f.size)}</small>}
                            </span>
                          )
                        )}
                      </div>
                    )}
                  </div>
                </article>
              </Fragment>
            );
          })
        )}
      </div>

      <CommunityComposer channel={channel} members={members.filter((u) => u.id !== currentUser.id)} placeholder={isDm ? `Message ${title}` : `Message #${title}`} />
    </>
  );
}

// ---------- composer with attachments and @mentions ----------

function CommunityComposer({ channel, members, placeholder }) {
  const { postCommunityMessage } = useMarketplace();
  const [text, setText] = useState('');
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [mention, setMention] = useState(null); // { query, start, end, index }
  const taRef = useRef(null);
  const fileRef = useRef(null);
  const listId = `cm-mentions-${channel.id}`;

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(160, Math.max(ta.scrollHeight, 40))}px`;
  }, [text]);

  const suggestions = useMemo(() => {
    if (!mention) return [];
    const q = mention.query.toLowerCase();
    return members.filter((u) => {
      const n = u.name.toLowerCase();
      return !q || n.startsWith(q) || n.split(/\s+/).some((part) => part.startsWith(q));
    }).slice(0, 6);
  }, [mention, members]);
  const menuOpen = suggestions.length > 0;

  const detect = (value, caret) => {
    const before = value.slice(0, caret);
    const m = before.match(/(?:^|\s)@([^\s@]*(?: [^\s@]*)?)$/);
    if (!m) return setMention(null);
    setMention((cur) => ({ query: m[1], start: caret - m[1].length - 1, end: caret, index: cur?.index && cur.query === m[1] ? cur.index : 0 }));
  };

  const pick = (u) => {
    const next = `${text.slice(0, mention.start)}@${u.name} ${text.slice(mention.end)}`;
    const caret = mention.start + u.name.length + 2;
    setText(next);
    setMention(null);
    requestAnimationFrame(() => {
      taRef.current?.focus();
      taRef.current?.setSelectionRange(caret, caret);
    });
  };

  const addFiles = async (list) => {
    setError('');
    const picked = Array.from(list || []).slice(0, MAX_FILES - files.length);
    if (!picked.length) {
      if (list?.length) setError(`Attach up to ${MAX_FILES} files at a time.`);
      return;
    }
    try {
      const next = await Promise.all(
        picked.map(async (f) =>
          f.type.startsWith('image/')
            ? { name: f.name, size: f.size, type: 'image/jpeg', dataUrl: await downscaleImage(f, 1200) }
            : { name: f.name, size: f.size, type: f.type || 'application/octet-stream' }
        )
      );
      setFiles((cur) => [...cur, ...next].slice(0, MAX_FILES));
    } catch (e) {
      setError(e.message);
    }
  };

  const submit = (e) => {
    e?.preventDefault();
    if ((!text.trim() && !files.length) || busy) return;
    setBusy(true);
    const res = postCommunityMessage.silent(channel.id, { text, files });
    setBusy(false);
    if (res.ok) {
      setText('');
      setFiles([]);
      setError('');
      setMention(null);
    } else setError(res.error);
  };

  const onKeyDown = (e) => {
    if (menuOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const d = e.key === 'ArrowDown' ? 1 : -1;
        setMention((m) => ({ ...m, index: (m.index + d + suggestions.length) % suggestions.length }));
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        pick(suggestions[Math.min(mention.index, suggestions.length - 1)]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setMention(null);
        return;
      }
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
  };

  const activeIndex = menuOpen ? Math.min(mention.index, suggestions.length - 1) : -1;

  return (
    <div className="cm-composer">
      {menuOpen && (
        <ul className="cm-mentions" id={listId} role="listbox" aria-label="Mention someone">
          {suggestions.map((u, i) => (
            <li key={u.id} id={`${listId}-${u.id}`} role="option" aria-selected={i === activeIndex}>
              <button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(u)}>
                <Avatar name={u.name} />
                {u.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="tu-composer-form" onSubmit={submit}>
        {files.length > 0 && (
          <div className="pt-att-tray">
            {files.map((f, i) => (
              <span key={i} className="pt-att-chip">
                {f.dataUrl ? <img src={f.dataUrl} alt="" width="28" height="28" /> : <FileText size={16} aria-hidden="true" />}
                <span>{f.name}</span>
                <button type="button" className="pt-iconbtn" aria-label={`Remove ${f.name}`} onClick={() => setFiles((x) => x.filter((_, j) => j !== i))}>
                  <X size={14} />
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="tu-composer">
          <label htmlFor={`cm-text-${channel.id}`} className="visually-hidden">
            {placeholder}
          </label>
          <textarea
            id={`cm-text-${channel.id}`}
            ref={taRef}
            className="lw-textarea"
            rows={1}
            maxLength={4000}
            placeholder={placeholder}
            value={text}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? listId : undefined}
            aria-activedescendant={menuOpen ? `${listId}-${suggestions[activeIndex]?.id}` : undefined}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={`cm-note-${channel.id}`}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError('');
              detect(e.target.value, e.target.selectionStart);
            }}
            onClick={(e) => detect(e.target.value, e.target.selectionStart)}
            onBlur={() => setMention(null)}
            onKeyDown={onKeyDown}
            onPaste={(e) => {
              if (e.clipboardData?.files?.length) {
                e.preventDefault();
                addFiles(e.clipboardData.files);
              }
            }}
          />
          <input
            ref={fileRef}
            type="file"
            multiple
            hidden
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <button type="button" className="tu-icon-btn" aria-label="Attach files" title="Attach photos or files" disabled={files.length >= MAX_FILES} onClick={() => fileRef.current?.click()}>
            <Paperclip size={18} />
          </button>
          <button type="submit" className="lw-btn lw-btn-primary tu-send" aria-busy={busy || undefined} disabled={!text.trim() && !files.length}>
            {busy && <Spinner />}
            Send
          </button>
        </div>
        {error ? (
          <p id={`cm-note-${channel.id}`} className="tu-composer-note is-error" role="alert">
            <TriangleAlert size={14} aria-hidden="true" />
            <span>{error}</span>
          </p>
        ) : (
          <p id={`cm-note-${channel.id}`} className="cm-audit">
            <Lock size={12} aria-hidden="true" />
            Messages are kept for company audit logs and screened by platform safety filters. Type @ to mention someone.
          </p>
        )}
      </form>
    </div>
  );
}

// ---------- new channel ----------

function NewChannelDialog({ open, companyId, onClose, onCreated }) {
  const { createChannel, showToast } = useMarketplace();
  const [f, setF] = useState({ name: '', topic: '' });
  const [error, setError] = useState('');
  const close = () => {
    onClose();
    setTimeout(() => {
      setF({ name: '', topic: '' });
      setError('');
    }, 0);
  };
  const submit = () => {
    const res = createChannel.silent(companyId, f);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    showToast(`#${res.result.channelName} created`);
    onCreated(res.result);
    close();
  };
  return (
    <Dialog
      open={open}
      onClose={close}
      title="New channel"
      description="Everyone in the workspace, including roster workers, can read and post in channels."
      footer={
        <>
          <button type="button" className="lw-btn lw-btn-outline" onClick={close}>
            Cancel
          </button>
          <button type="button" className="lw-btn lw-btn-primary" onClick={submit}>
            Create channel
          </button>
        </>
      }
    >
      <div className="tu-form">
        <Field label="Name" error={error} help="Lowercase, numbers and hyphens, like site-photos." htmlFor="ch-name">
          {(a) => (
            <div className="pt-input-prefix">
              <span aria-hidden="true">#</span>
              <input
                {...a}
                className="lw-input"
                autoComplete="off"
                value={f.name}
                onChange={(e) => {
                  setF({ ...f, name: e.target.value });
                  setError('');
                }}
                onKeyDown={(e) => e.key === 'Enter' && submit()}
              />
            </div>
          )}
        </Field>
        <Field label="Topic" optional htmlFor="ch-topic">
          {(a) => <input {...a} className="lw-input" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} placeholder="What this channel is for" />}
        </Field>
      </div>
    </Dialog>
  );
}
