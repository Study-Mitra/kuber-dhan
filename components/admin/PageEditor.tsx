'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { changeListItem, loadElement, saveElement, saveSeo, uploadImage } from '@/app/(admin)/admin/pages/actions';
import type { EditableElement, ItemChange, Region } from '@/lib/cms/annotate';
import type { Seo } from '@/lib/cms/store';
import ElementPanel from './ElementPanel';
import SeoForm from './SeoForm';

type Selection = { element: EditableElement; region: Region; version: string };
type Message = { kind: 'error' | 'success'; text: string } | null;

// Injected into the preview only; colours are admin.css --a-primary / --a-secondary.
const EDIT_CSS = `
[data-kd-id] { cursor: pointer; }
[data-kd-id]:hover { outline: 2px dashed #c89200 !important; outline-offset: 2px; }
[data-kd-selected] { outline: 2px solid #0b2350 !important; outline-offset: 2px; }
/* Theme hover overlays (gallery links) sit on top of the photo and would take the click. */
*::before, *::after { pointer-events: none !important; }
`;

export default function PageEditor({ slug, path, seo }: { slug: string; path: string; seo: Seo }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const scrollY = useRef(0);
  const [src, setSrc] = useState(path);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [busy, setBusy] = useState<'save' | 'upload' | null>(null);
  const [message, setMessage] = useState<Message>(null);

  const select = useCallback(
    async (id: string) => {
      setMessage(null);
      const res = await loadElement(slug, id);
      if (!res.ok) return setMessage({ kind: 'error', text: res.error });
      setSelection({ element: res.element, region: res.region, version: res.version });
    },
    [slug],
  );

  const markSelected = useCallback((id: string | null) => {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    doc.querySelectorAll('[data-kd-selected]').forEach((el) => el.removeAttribute('data-kd-selected'));
    if (id) doc.querySelector(`[data-kd-id="${id}"]`)?.setAttribute('data-kd-selected', '');
  }, []);

  useEffect(() => markSelected(selection?.element.id ?? null), [selection, markSelected]);

  function onFrameLoad() {
    const win = frame.current?.contentWindow;
    const doc = frame.current?.contentDocument;
    if (!win || !doc) return;
    const style = doc.createElement('style');
    style.textContent = EDIT_CSS;
    doc.head.appendChild(style);
    // Capture phase, so the site's own click handlers (menus, sliders, popups) and link navigation never run.
    doc.addEventListener(
      'click',
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        const el = (e.target as Element).closest('[data-kd-id]');
        if (el) select(el.getAttribute('data-kd-id')!);
      },
      true,
    );
    doc.addEventListener('submit', (e) => e.preventDefault(), true);
    win.scrollTo(0, scrollY.current);
  }

  function reloadPreview() {
    scrollY.current = frame.current?.contentWindow?.scrollY ?? 0;
    setSrc(`${path}?kd=${Date.now()}`);
  }

  async function onSaveElement(edit: Parameters<typeof saveElement>[3]) {
    if (!selection) return;
    setBusy('save');
    const res = await saveElement(slug, selection.element.id, selection.version, edit);
    setBusy(null);
    if (!res.ok) return setMessage({ kind: 'error', text: res.error });
    setSelection(null);
    setMessage({ kind: 'success', text: 'Saved. The live site shows it now.' });
    reloadPreview();
  }

  async function onItem(change: ItemChange) {
    if (!selection) return;
    setBusy('save');
    const res = await changeListItem(slug, selection.element.id, selection.version, change);
    setBusy(null);
    if (!res.ok) return setMessage({ kind: 'error', text: res.error });
    setSelection(null);
    setMessage({ kind: 'success', text: change === 'duplicate' ? 'Copy added. Click it to change its text or photo.' : 'Item removed.' });
    reloadPreview();
  }

  async function onUpload(file: File): Promise<string | null> {
    const data = new FormData();
    data.append('file', file);
    setBusy('upload');
    const res = await uploadImage(data);
    setBusy(null);
    if (!res.ok) {
      setMessage({ kind: 'error', text: res.error });
      return null;
    }
    return res.url;
  }

  async function onSaveSeo(next: Seo) {
    setBusy('save');
    const res = await saveSeo(slug, next);
    setBusy(null);
    setMessage(res.ok ? { kind: 'success', text: 'Page settings saved.' } : { kind: 'error', text: res.error });
  }

  return (
    <div className="a-split">
      <iframe ref={frame} className="a-frame" src={src} onLoad={onFrameLoad} title="Page preview" />
      <aside className="a-card a-card-pad a-panel">
        {message ? <p className={`a-msg a-msg-${message.kind}`}>{message.text}</p> : null}
        {selection ? (
          <ElementPanel
            key={selection.element.id + selection.version}
            element={selection.element}
            region={selection.region}
            saving={busy === 'save'}
            uploading={busy === 'upload'}
            onSave={onSaveElement}
            onUpload={onUpload}
            onItem={onItem}
            onCancel={() => setSelection(null)}
          />
        ) : (
          <SeoForm initial={seo} saving={busy === 'save'} onSave={onSaveSeo} />
        )}
      </aside>
    </div>
  );
}
