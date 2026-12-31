'use client';

import { useState } from 'react';
import { saveMenu } from '@/app/(admin)/admin/menu/actions';
import { MAX_TOP_MENU_CHARS } from '@/lib/cms/menu-limits';
import type { MenuItem, MenuKind } from '@/lib/cms/menu';
import Field from './Field';

type Message = { kind: 'error' | 'success'; text: string } | null;

const MAX_HEADER_ITEMS = 8;

const blank = (): MenuItem => ({ label: '', href: '', children: [] });

function moved<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
}

type RowProps = {
  id: string;
  item: MenuItem;
  index: number;
  count: number;
  indent: boolean;
  confirming: string | null;
  busy: boolean;
  onChange: (patch: Partial<MenuItem>) => void;
  onMove: (to: number) => void;
  onAskRemove: (id: string | null) => void;
  onRemove: () => void;
};

function Row({ id, item, index, count, indent, confirming, busy, onChange, onMove, onAskRemove, onRemove }: RowProps) {
  return (
    <div style={{ marginLeft: indent ? 32 : 0, marginBottom: 12 }}>
      <div className="a-row">
        <Field label="Label" htmlFor={`kd-menu-label-${id}`}>
          <input id={`kd-menu-label-${id}`} className="a-input" type="text" maxLength={40} value={item.label} onChange={(e) => onChange({ label: e.target.value })} />
        </Field>
        <Field label="Link" hint="e.g. /membership/ for a page on this site, or https://… for another site" htmlFor={`kd-menu-href-${id}`}>
          <input id={`kd-menu-href-${id}`} className="a-input" type="text" value={item.href} onChange={(e) => onChange({ href: e.target.value })} />
        </Field>
      </div>
      <div className="a-toolbar" style={{ marginBottom: 0 }}>
        <button className="a-btn" type="button" disabled={busy || index === 0} onClick={() => onMove(index - 1)} aria-label="Move up">
          ↑
        </button>
        <button className="a-btn" type="button" disabled={busy || index === count - 1} onClick={() => onMove(index + 1)} aria-label="Move down">
          ↓
        </button>
        {confirming === id ? (
          <>
            <span className="a-panel-note" style={{ margin: 0 }}>
              Remove {item.label || 'this item'}?
            </span>
            <button className="a-btn a-btn-danger" type="button" disabled={busy} onClick={onRemove}>
              Yes, remove
            </button>
            <button className="a-btn" type="button" disabled={busy} onClick={() => onAskRemove(null)}>
              Cancel
            </button>
          </>
        ) : (
          <button className="a-btn a-btn-danger" type="button" disabled={busy} onClick={() => onAskRemove(id)}>
            Remove
          </button>
        )}
      </div>
    </div>
  );
}

export default function MenuEditor({ which, initial, saveLabel }: { which: MenuKind; initial: MenuItem[]; saveLabel: string }) {
  const [items, setItems] = useState(initial);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const nested = which === 'header';
  const letters = items.reduce((sum, i) => sum + i.label.trim().length, 0);
  const atLimit = nested && items.length >= MAX_HEADER_ITEMS;

  const edit = (next: MenuItem[]) => {
    setConfirming(null);
    setItems(next);
  };
  const editItem = (i: number, change: (item: MenuItem) => MenuItem) => edit(items.map((it, k) => (k === i ? change(it) : it)));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const res = await saveMenu(which, items);
    setSaving(false);
    setMessage(res.ok ? { kind: 'success', text: 'Saved. Every page shows the new menu now.' } : { kind: 'error', text: res.error });
  }

  return (
    <form className="a-card a-card-pad" onSubmit={onSubmit} style={{ marginBottom: 16 }}>
      <h2>{nested ? 'Header menu' : 'Footer links'}</h2>
      {message ? (
        <p className={`a-msg a-msg-${message.kind}`} role={message.kind === 'error' ? 'alert' : undefined}>
          {message.text}
        </p>
      ) : null}
      {items.length === 0 ? <p className="a-empty">No items yet.</p> : null}
      {items.map((item, i) => (
        <section key={i} style={{ marginBottom: 20 }}>
          <Row
            id={`${which}-${i}`}
            item={item}
            index={i}
            count={items.length}
            indent={false}
            confirming={confirming}
            busy={saving}
            onChange={(patch) => editItem(i, (it) => ({ ...it, ...patch }))}
            onMove={(to) => edit(moved(items, i, to))}
            onAskRemove={setConfirming}
            onRemove={() => edit(items.filter((_, k) => k !== i))}
          />
          {nested
            ? item.children.map((child, j) => (
                <Row
                  key={j}
                  id={`${which}-${i}-${j}`}
                  item={child}
                  index={j}
                  count={item.children.length}
                  indent
                  confirming={confirming}
                  busy={saving}
                  onChange={(patch) => editItem(i, (it) => ({ ...it, children: it.children.map((c, k) => (k === j ? { ...c, ...patch } : c)) }))}
                  onMove={(to) => editItem(i, (it) => ({ ...it, children: moved(it.children, j, to) }))}
                  onAskRemove={setConfirming}
                  onRemove={() => editItem(i, (it) => ({ ...it, children: it.children.filter((_, k) => k !== j) }))}
                />
              ))
            : null}
          {nested ? (
            <div style={{ marginLeft: 32 }}>
              <button className="a-btn" type="button" disabled={saving} onClick={() => editItem(i, (it) => ({ ...it, children: [...it.children, blank()] }))}>
                Add sub-item
              </button>
            </div>
          ) : null}
        </section>
      ))}
      {nested ? (
        <p className={letters > MAX_TOP_MENU_CHARS ? 'a-msg a-msg-error' : 'a-panel-note'}>
          Main menu text: {letters} / {MAX_TOP_MENU_CHARS}
        </p>
      ) : null}
      <div className="a-toolbar">
        <button className="a-btn" type="button" disabled={saving || atLimit} onClick={() => edit([...items, blank()])}>
          Add item
        </button>
        {atLimit ? <span className="a-panel-note" style={{ margin: 0 }}>The top menu can have 8 main links. Put extra links under a dropdown with Add sub-item.</span> : null}
        <button className="a-btn a-btn-primary" type="submit" disabled={saving}>
          {saving ? 'Saving…' : saveLabel}
        </button>
      </div>
    </form>
  );
}
