'use client';

import { useState } from 'react';
import type { EditableElement, ElementEdit, ItemChange, Region } from '@/lib/cms/annotate';
import Field from './Field';
import ImageField from './ImageField';

const REGION_NOTE: Record<Region, string> = {
  main: 'Only this page changes.',
  header: 'This is in the header. The change shows on every page.',
  footer: 'This is in the footer. The change shows on every page.',
};

const TAG_LABEL: Record<string, string> = {
  a: 'Link',
  img: 'Image',
  button: 'Button',
  p: 'Paragraph',
  li: 'List item',
  h1: 'Heading',
  h2: 'Heading',
  h3: 'Heading',
  h4: 'Heading',
  h5: 'Heading',
  h6: 'Heading',
};

const decodeText = (html: string) => {
  const t = document.createElement('textarea');
  t.innerHTML = html;
  return t.value;
};

/** Form for one clicked element. Keyed by element id by the parent, so state resets per selection. */
export default function ElementPanel({
  element,
  region,
  saving,
  uploading,
  onSave,
  onUpload,
  onItem,
  onCancel,
}: {
  element: EditableElement;
  region: Region;
  saving: boolean;
  uploading: boolean;
  onSave: (edit: ElementEdit) => void;
  onUpload: (file: File) => Promise<string | null>;
  onItem: (change: ItemChange) => void;
  onCancel: () => void;
}) {
  const isImage = element.tag === 'img';
  const isLink = element.tag === 'a';
  const [content, setContent] = useState(element.hasMarkup ? element.html : decodeText(element.html));
  const [href, setHref] = useState(element.href ?? '');
  const [newTab, setNewTab] = useState(element.target === '_blank');
  const [src, setSrc] = useState(element.src ?? '');
  const [alt, setAlt] = useState(element.alt ?? '');

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (isImage) return onSave({ src, alt });
    const edit: ElementEdit = element.hasMarkup ? { html: content } : { text: content };
    if (isLink) Object.assign(edit, { href, newTab });
    onSave(edit);
  }

  return (
    <form onSubmit={submit}>
      <h2>{TAG_LABEL[element.tag] ?? 'Text'}</h2>
      <p className="a-panel-note">{REGION_NOTE[region]}</p>
      {/\{\{\w+\}\}/.test(`${element.html}${element.href ?? ''}`) ? (
        <p className="a-panel-note">
          Words in {'{{ }}'} like {'{{phone}}'} are filled in from <a href="/admin/settings">Site settings</a>. Keep them to stay in sync.
        </p>
      ) : null}

      {isImage ? (
        <>
          <ImageField
            value={src}
            uploading={uploading}
            onChange={setSrc}
            onPickFile={async (file) => {
              const url = await onUpload(file);
              if (url) setSrc(url);
            }}
          />
          <Field label="Alt text" hint="read by screen readers and Google" htmlFor="kd-alt">
            <input id="kd-alt" className="a-input" value={alt} onChange={(e) => setAlt(e.target.value)} />
          </Field>
        </>
      ) : (
        <Field label="Content" hint={element.hasMarkup ? 'HTML, keep the tags' : undefined} htmlFor="kd-content">
          <textarea id="kd-content" className="a-textarea" value={content} onChange={(e) => setContent(e.target.value)} />
        </Field>
      )}

      {isLink ? (
        <>
          <Field label="Link to" hint="/about/, https://…, tel:…, mailto:…" htmlFor="kd-href">
            <input id="kd-href" className="a-input" value={href} onChange={(e) => setHref(e.target.value)} />
          </Field>
          <div className="a-field">
            <label>
              <input type="checkbox" checked={newTab} onChange={(e) => setNewTab(e.target.checked)} /> Open in a new tab
            </label>
          </div>
        </>
      ) : null}

      <div className="a-toolbar">
        <button className="a-btn a-btn-primary" type="submit" disabled={saving || uploading}>
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button className="a-btn" type="button" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
      </div>

      {element.inList ? (
        <div className="a-field" style={{ marginTop: 24 }}>
          <h2>List item</h2>
          <p className="a-panel-note">
            This is one item in a list (for example a question, a card or a photo). Add a copy to make a new item, then edit
            the copy.
          </p>
          <div className="a-toolbar">
            <button className="a-btn" type="button" disabled={saving} onClick={() => onItem('duplicate')}>
              Add a copy
            </button>
            <button
              className="a-btn a-btn-danger"
              type="button"
              disabled={saving}
              onClick={() => window.confirm('Remove this item from the page?') && onItem('remove')}
            >
              Remove
            </button>
          </div>
        </div>
      ) : null}
    </form>
  );
}
