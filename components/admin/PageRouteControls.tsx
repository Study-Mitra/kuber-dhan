'use client';

import { useState, useTransition } from 'react';
import { changePageAddress, changePageHidden } from '@/app/(admin)/admin/pages/route-actions';

type Mode = 'idle' | 'address' | 'hide';

export default function PageRouteControls({
  slug,
  path,
  original,
  hidden,
  isHome,
}: {
  slug: string;
  path: string;
  original: string;
  hidden: boolean;
  isHome: boolean;
}) {
  const [mode, setMode] = useState<Mode>('idle');
  const [address, setAddress] = useState(path);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(task: () => ReturnType<typeof changePageAddress>) {
    setError(null);
    startTransition(async () => {
      const res = await task();
      if (res.ok) setMode('idle');
      else setError(res.error);
    });
  }

  function open(next: Mode) {
    setError(null);
    setAddress(path);
    setMode(next);
  }

  return (
    <div>
      <div className="a-toolbar" style={{ marginBottom: 0, justifyContent: 'flex-end' }}>
        {hidden ? null : (
          <a className="a-btn" href={path} target="_blank" rel="noreferrer">
            View
          </a>
        )}
        <a className="a-btn a-btn-primary" href={`/admin/pages/${slug}`}>
          Edit
        </a>
        {isHome || mode !== 'idle' ? null : (
          <>
            <button className="a-btn" type="button" onClick={() => open('address')}>
              Change address
            </button>
            {hidden ? (
              <button className="a-btn" type="button" disabled={pending} onClick={() => run(() => changePageHidden(slug, false))}>
                {pending ? 'Showing…' : 'Show'}
              </button>
            ) : (
              <button className="a-btn" type="button" onClick={() => open('hide')}>
                Hide
              </button>
            )}
          </>
        )}
      </div>

      {mode === 'address' ? (
        <form
          style={{ marginTop: 8, textAlign: 'left' }}
          onSubmit={(e) => {
            e.preventDefault();
            run(() => changePageAddress(slug, address));
          }}
        >
          <div className="a-row">
            <input
              className="a-input"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              aria-label="New address"
              placeholder="/join-us/"
              disabled={pending}
            />
            <button className="a-btn a-btn-primary" type="submit" disabled={pending}>
              {pending ? 'Saving…' : 'Save'}
            </button>
            {path !== original ? (
              <button className="a-btn" type="button" disabled={pending} onClick={() => run(() => changePageAddress(slug, null))}>
                Use original address
              </button>
            ) : null}
            <button className="a-btn" type="button" disabled={pending} onClick={() => setMode('idle')}>
              Cancel
            </button>
          </div>
          <p className="a-panel-note">
            The old address will forward to the new one, so shared links keep working. Menu links are updated for you; links
            inside page text keep the old address and are forwarded.
          </p>
        </form>
      ) : null}

      {mode === 'hide' ? (
        <div style={{ marginTop: 8, textAlign: 'left' }}>
          <div className="a-toolbar" style={{ marginBottom: 0 }}>
            <span className="a-panel-note">Hide this page?</span>
            <button className="a-btn a-btn-danger" type="button" disabled={pending} onClick={() => run(() => changePageHidden(slug, true))}>
              {pending ? 'Hiding…' : 'Yes, hide'}
            </button>
            <button className="a-btn" type="button" disabled={pending} onClick={() => setMode('idle')}>
              Cancel
            </button>
          </div>
          <p className="a-panel-note">Hidden pages show &ldquo;Page not found&rdquo; to visitors.</p>
        </div>
      ) : null}

      {error ? (
        <p className="a-msg a-msg-error" role="alert" style={{ marginBottom: 0, textAlign: 'left' }}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
