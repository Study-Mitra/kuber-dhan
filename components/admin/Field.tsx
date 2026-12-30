import type { ReactNode } from 'react';

export default function Field({ label, hint, htmlFor, children }: { label: string; hint?: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="a-field">
      <label htmlFor={htmlFor}>
        {label}
        {hint ? <span className="a-hint">{hint}</span> : null}
      </label>
      {children}
    </div>
  );
}
