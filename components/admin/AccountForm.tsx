'use client';

import { useActionState } from 'react';
import { changePassword, type PasswordResult } from '@/app/(admin)/admin/account/actions';
import Field from './Field';

export default function AccountForm() {
  const [state, formAction, pending] = useActionState(changePassword, null);
  const result: PasswordResult | null = state;

  return (
    <form className="a-card a-card-pad" action={formAction} style={{ maxWidth: 480 }}>
      {result?.ok ? <p className="a-msg a-msg-success">Password changed.</p> : null}
      {result && !result.ok ? (
        <p className="a-msg a-msg-error" role="alert">
          {result.error}
        </p>
      ) : null}

      <Field label="Current password" htmlFor="kd-current">
        <input className="a-input" id="kd-current" name="current" type="password" autoComplete="current-password" required />
      </Field>
      <Field label="New password" hint="At least 10 characters." htmlFor="kd-next">
        <input className="a-input" id="kd-next" name="next" type="password" autoComplete="new-password" minLength={10} required />
      </Field>
      <Field label="Repeat new password" htmlFor="kd-repeat">
        <input className="a-input" id="kd-repeat" name="repeat" type="password" autoComplete="new-password" required />
      </Field>
      <p className="a-panel-note">Changing your password signs you out on every other device.</p>
      <button className="a-btn a-btn-primary" type="submit" disabled={pending}>
        {pending ? 'Saving…' : 'Change password'}
      </button>
    </form>
  );
}
