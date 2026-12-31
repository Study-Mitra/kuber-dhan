'use client';

import { useState, useTransition } from 'react';
import { restoreRevision } from '@/app/(admin)/admin/history/actions';

export default function RestoreButton({ id }: { id: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onRestore() {
    setError(null);
    startTransition(async () => {
      const res = await restoreRevision(id);
      if (!res.ok) setError(res.error);
      setConfirming(false);
    });
  }

  return (
    <div>
      {confirming ? (
        <div className="a-toolbar" style={{ marginBottom: 0 }}>
          <span className="a-panel-note">Put this version back?</span>
          <button className="a-btn a-btn-primary" type="button" disabled={pending} onClick={onRestore}>
            {pending ? 'Restoring…' : 'Yes, restore'}
          </button>
          <button className="a-btn" type="button" disabled={pending} onClick={() => setConfirming(false)}>
            Cancel
          </button>
        </div>
      ) : (
        <button className="a-btn" type="button" onClick={() => setConfirming(true)}>
          Restore
        </button>
      )}
      {error ? (
        <p className="a-msg a-msg-error" role="alert" style={{ marginBottom: 0 }}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
