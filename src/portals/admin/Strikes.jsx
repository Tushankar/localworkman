// Moderation strikes: each blocked message adds one; the third escalates as a
// 'Repeat offender' flag. Admins can reset the count after a review.
import { useState } from 'react';
import { useMarketplace } from '../../hooks/useMarketplace';
import { Badge } from '../../portal/ui';
import { ConfirmDialog } from './adminKit';

export default function Strikes({ user, compact = false }) {
  const { rawState: s, adminUpdate, showToast } = useMarketplace();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  const n = user.moderationStrikes || 0;
  const tone = n >= 3 ? 'danger' : n > 0 ? 'warn' : 'off';

  return (
    <span className="pt-row" style={{ flexWrap: 'nowrap' }}>
      <Badge tone={tone}>
        {n} of 3{compact ? '' : ' strikes'}
      </Badge>
      {n > 0 && (
        <button type="button" className="lw-btn pt-btn-ghost lw-btn-sm" onClick={() => setOpen(true)}>
          Reset strikes
        </button>
      )}
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Reset strikes for ${user.name}?`}
        description="The count goes back to zero. Past flags stay in the moderation queue and the reset is written to the audit log."
        confirmLabel="Reset strikes"
        onConfirm={() => {
          adminUpdate({ users: s.users.map((u) => (u.id === user.id ? { ...u, moderationStrikes: 0 } : u)) }, 'Reset moderation strikes', `${user.name} (was ${n})`);
          showToast(`Strikes reset for ${user.name}`);
          setOpen(false);
        }}
      />
    </span>
  );
}
