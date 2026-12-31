'use client';

import { useState } from 'react';
import { addAdmin, removeAdminUser, resetAdminPassword, type AddResult } from '@/app/(admin)/admin/users/actions';
import Field from './Field';

type Row = { email: string; createdAt: string };
type Message = { kind: 'error' | 'success'; text: string } | null;

function PasswordNotice({ email, password }: { email: string; password: string }) {
  return (
    <p className="a-msg a-msg-success">
      Give this password to {email}. It is shown only once; they can change it after signing in.
      <br />
      <code>{password}</code>
    </p>
  );
}

export default function UsersPanel({ rows, self }: { rows: Row[]; self: string }) {
  const [issued, setIssued] = useState<AddResult | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Message>(null);

  async function run(task: () => Promise<{ ok: boolean; error?: string } | AddResult>): Promise<boolean> {
    setBusy(true);
    setError(null);
    setIssued(null);
    const res = await task();
    setBusy(false);
    setConfirming(null);
    if (!res.ok) setError({ kind: 'error', text: (res as { error: string }).error });
    else if ('password' in res) setIssued(res);
    return res.ok;
  }

  async function onAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await run(() => addAdmin(new FormData(form)))) form.reset();
  }

  return (
    <>
      {error ? (
        <p className="a-msg a-msg-error" role="alert">
          {error.text}
        </p>
      ) : null}
      {issued?.ok ? <PasswordNotice email={issued.email} password={issued.password} /> : null}

      <div className="a-card a-table-wrap">
        <table className="a-table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Added on</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.email}>
                <td>
                  {r.email} {r.email === self ? <span className="a-badge">You</span> : null}
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {new Date(r.createdAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium' })}
                </td>
                <td>
                  {r.email === self ? null : confirming === r.email ? (
                    <div className="a-toolbar" style={{ marginBottom: 0 }}>
                      <span className="a-panel-note">Remove {r.email}?</span>
                      <button className="a-btn a-btn-danger" type="button" disabled={busy} onClick={() => run(() => removeAdminUser(r.email))}>
                        Yes, remove
                      </button>
                      <button className="a-btn" type="button" disabled={busy} onClick={() => setConfirming(null)}>
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="a-toolbar" style={{ marginBottom: 0 }}>
                      <button className="a-btn" type="button" disabled={busy} onClick={() => run(() => resetAdminPassword(r.email))}>
                        Reset password
                      </button>
                      <button className="a-btn a-btn-danger" type="button" disabled={busy} onClick={() => setConfirming(r.email)}>
                        Remove
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form className="a-card a-card-pad" onSubmit={onAdd} style={{ marginTop: 16, maxWidth: 480 }}>
        <h2>Add admin</h2>
        <Field label="Email" htmlFor="kd-new-admin">
          <input className="a-input" id="kd-new-admin" name="email" type="email" autoComplete="off" required />
        </Field>
        <button className="a-btn a-btn-primary" type="submit" disabled={busy}>
          {busy ? 'Adding…' : 'Add admin'}
        </button>
      </form>
    </>
  );
}
