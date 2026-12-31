'use client';

import { useState } from 'react';
import { saveSiteSettings } from '@/app/(admin)/admin/settings/actions';
import { SETTING_FIELDS, type SiteSettings } from '@/lib/site/fields';
import Field from './Field';

type Message = { kind: 'error' | 'success'; text: string } | null;

const GROUPS = [...new Set(SETTING_FIELDS.map((f) => f.group))];

export default function SettingsForm({ initial }: { initial: SiteSettings }) {
  const [values, setValues] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const res = await saveSiteSettings(values);
    setSaving(false);
    setMessage(res.ok ? { kind: 'success', text: 'Saved. Every page shows the new details now.' } : { kind: 'error', text: res.error });
  }

  return (
    <form className="a-card a-card-pad" onSubmit={onSubmit}>
      {message ? <p className={`a-msg a-msg-${message.kind}`}>{message.text}</p> : null}
      {GROUPS.map((group) => (
        <section key={group} style={{ marginBottom: 24 }}>
          <h2>{group}</h2>
          {SETTING_FIELDS.filter((f) => f.group === group).map(({ key, label, hint, optional, url, choices }) => (
            <Field key={key} label={label} hint={hint} htmlFor={`kd-setting-${key}`}>
              {choices ? (
                <select id={`kd-setting-${key}`} className="a-select" value={values[key]} onChange={(e) => setValues({ ...values, [key]: e.target.value })}>
                  {choices.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={`kd-setting-${key}`}
                  className="a-input"
                  type={url ? 'url' : 'text'}
                  placeholder={url ? 'https://…' : undefined}
                  value={values[key]}
                  onChange={(e) => setValues({ ...values, [key]: e.target.value })}
                  required={!optional}
                />
              )}
            </Field>
          ))}
        </section>
      ))}
      <button className="a-btn a-btn-primary" type="submit" disabled={saving}>
        {saving ? 'Saving…' : 'Save settings'}
      </button>
    </form>
  );
}
