// Warn / suspend / reinstate an account, with the confirm the action deserves.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMarketplace } from '../../hooks/useMarketplace';
import { Field } from '../../portal/ui';
import { ConfirmDialog } from './adminKit';

export default function UserActions({ user, size = '' }) {
  const { t } = useTranslation();
  const { warnUser, setUserStatus, showToast } = useMarketplace();
  const [dialog, setDialog] = useState(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  if (!user) return null;
  const suspended = user.status === 'suspended';
  const sm = size === 'sm' ? 'lw-btn-sm' : '';

  const close = () => {
    setDialog(null);
    setReason('');
    setError('');
  };

  return (
    <>
      <button type="button" className={`lw-btn lw-btn-outline ${sm}`} onClick={() => setDialog('warn')}>
        {t('admin.warn')}
      </button>
      {suspended ? (
        <button type="button" className={`lw-btn lw-btn-outline ${sm}`} onClick={() => setDialog('reinstate')}>
          {t('admin.reinstate')}
        </button>
      ) : (
        <button type="button" className={`lw-btn pt-btn-danger ${sm}`} onClick={() => setDialog('suspend')}>
          {t('admin.suspend')}
        </button>
      )}

      <ConfirmDialog
        open={dialog === 'warn'}
        onClose={close}
        title={`Warn ${user.name}`}
        description="They get an account notification and the warning count goes up by one."
        confirmLabel={t('admin.warn')}
        onConfirm={() => {
          if (reason.trim().length < 5) {
            setError('Say what the warning is for, in a few words.');
            document.getElementById('warn-reason')?.focus();
            return;
          }
          const res = warnUser(user.id, reason.trim());
          if (res.ok) {
            showToast(`Warning sent to ${user.name}`);
            close();
          }
        }}
      >
        <Field label="Reason" error={error} help={`Current warnings: ${user.warnings || 0}`} htmlFor="warn-reason">
          {(a) => <textarea {...a} className="lw-textarea" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Shared a phone number before booking" />}
        </Field>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === 'suspend'}
        onClose={close}
        danger
        title={`Suspend ${user.name}?`}
        description={user.role === 'trader' ? 'They can no longer sign in, and their storefront disappears from search.' : 'They can no longer sign in, request quotes or message traders.'}
        confirmLabel={t('admin.suspend')}
        onConfirm={() => {
          const res = setUserStatus(user.id, 'suspended');
          if (res.ok) showToast(`${user.name} suspended`);
          close();
        }}
      />

      <ConfirmDialog
        open={dialog === 'reinstate'}
        onClose={close}
        title={`Reinstate ${user.name}?`}
        description="Sign-in is restored straight away."
        confirmLabel={t('admin.reinstate')}
        onConfirm={() => {
          const res = setUserStatus(user.id, 'active');
          if (res.ok) showToast(`${user.name} reinstated`);
          close();
        }}
      />
    </>
  );
}
