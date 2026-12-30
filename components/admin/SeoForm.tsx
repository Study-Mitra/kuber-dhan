'use client';

import { useState } from 'react';
import type { Seo } from '@/lib/cms/store';
import Field from './Field';

export default function SeoForm({ initial, saving, onSave }: { initial: Seo; saving: boolean; onSave: (seo: Seo) => void }) {
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ title, description });
      }}
    >
      <h2>Page settings</h2>
      <p className="a-panel-note">Shown in the browser tab and in Google results. {'{{shortName}}'} is filled in from Site settings. Click any text or image on the page to edit it.</p>
      <Field label="Page title" htmlFor="kd-seo-title">
        <input id="kd-seo-title" className="a-input" value={title} onChange={(e) => setTitle(e.target.value)} required />
      </Field>
      <Field label="Description" htmlFor="kd-seo-description">
        <textarea id="kd-seo-description" className="a-textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <button className="a-btn a-btn-primary" type="submit" disabled={saving}>
        {saving ? 'Saving…' : 'Save settings'}
      </button>
    </form>
  );
}
