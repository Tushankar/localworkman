// Per-seat team access editor, used by the trader Team screen (Owner/Admin)
// and the admin trader detail Team panel (Platform Admin).

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { memberPermissions, TRADER_PERMISSIONS } from '../services/marketplaceService';
import { Dialog, Switch } from './ui';

export default function PermissionsDialog({ open, member, onClose, onSave }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState({});
  useEffect(() => {
    if (member) setDraft(memberPermissions(member));
  }, [member]);

  return (
    <Dialog
      open={open && !!member}
      onClose={onClose}
      title={member ? `Access for ${member.name}` : 'Access'}
      description="Control which parts of the trader workspace this seat can open and change. Assigned jobs are always visible to the assigned seat."
      footer={
        <>
          <button type="button" className="lw-btn lw-btn-outline" onClick={onClose}>
            {t('action.cancel')}
          </button>
          <button type="button" className="lw-btn lw-btn-primary" onClick={() => onSave?.(member, draft)}>
            Save permissions
          </button>
        </>
      }
    >
      <ul className="pt-perm-list">
        {TRADER_PERMISSIONS.map((p) => (
          <li key={p.key}>
            <div>
              <span className="pt-strong">{p.label}</span>
              <span className="pt-muted pt-small">{p.help}</span>
            </div>
            <Switch
              checked={!!draft[p.key]}
              onChange={(v) => setDraft((prev) => ({ ...prev, [p.key]: v }))}
              label={<span className="visually-hidden">{p.label}</span>}
            />
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
