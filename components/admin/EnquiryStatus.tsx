'use client';

import { useOptimistic, useState, useTransition } from 'react';
import { setEnquiryStatus } from '@/app/(admin)/admin/enquiries/actions';
import { ENQUIRY_STATUSES, STATUS_LABELS, type EnquiryStatus } from '@/lib/enquiries/validate';

export default function EnquiryStatusControl({ id, status }: { id: string; status: EnquiryStatus }) {
  const [shown, setShown] = useOptimistic(status);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value as EnquiryStatus;
    setError(null);
    startTransition(async () => {
      setShown(next);
      const res = await setEnquiryStatus(id, next);
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <div>
      <span className={`a-badge a-badge-${shown}`}>{STATUS_LABELS[shown]}</span>
      <select className="a-select" value={shown} disabled={pending} onChange={onChange} aria-label="Status">
        {ENQUIRY_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      {error ? (
        <p className="a-msg a-msg-error" style={{ marginBottom: 0 }}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
