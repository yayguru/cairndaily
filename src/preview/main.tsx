import '../client/index.css';

import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { utcDateKey } from '../shared/date';
import { GameApp } from '../client/views/GameApp';
import { Splash } from '../client/views/Splash';

function readCookie(name: string): string | undefined {
  const match = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  if (!match) return undefined;
  return decodeURIComponent(match.slice(name.length + 1));
}

function writeCookie(name: string, value: string): void {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/`;
}

type View = 'splash' | 'game';

// `?bare&view=game` hides the harness bar so screenshots show only the post.
const params = new URLSearchParams(window.location.search);
const bare = params.has('bare');
const initialView: View = params.get('view') === 'game' ? 'game' : 'splash';

const PreviewShell = () => {
  const [date, setDate] = useState(readCookie('cairn_date') ?? utcDateKey());
  const [user, setUser] = useState(readCookie('cairn_user') ?? 'preview-user');
  const [view, setView] = useState<View>(initialView);
  const [toast, setToast] = useState<string | null>(null);
  const [rev, setRev] = useState(0);

  useEffect(() => {
    writeCookie('cairn_date', date);
    writeCookie('cairn_user', user);
  }, [date, user]);

  useEffect(() => {
    const onExpand = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (detail === 'game') setView('game');
    };
    const onToast = (event: Event) => {
      setToast((event as CustomEvent<string>).detail);
      window.setTimeout(() => setToast(null), 2400);
    };
    window.addEventListener('cairn-expand', onExpand);
    window.addEventListener('cairn-toast', onToast);
    return () => {
      window.removeEventListener('cairn-expand', onExpand);
      window.removeEventListener('cairn-toast', onToast);
    };
  }, []);

  const remount = (nextDate = date, nextUser = user) => {
    writeCookie('cairn_date', nextDate);
    writeCookie('cairn_user', nextUser);
    setRev((value) => value + 1);
  };

  return (
    <div className="h-full flex flex-col" style={{ background: 'var(--paper)' }}>
      <header
        hidden={bare}
        className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm"
        style={{ background: 'var(--paper-deep)', borderBottom: '1px solid var(--line)' }}
      >
        <strong className="wordmark">Cairn preview</strong>
        <label>
          Date{' '}
          <input
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              remount(event.target.value, user);
            }}
          />
        </label>
        <label>
          User{' '}
          <input
            value={user}
            onChange={(event) => setUser(event.target.value)}
            onBlur={() => remount(date, user)}
          />
        </label>
        <button type="button" className="ghost-btn" data-active={view === 'splash'} onClick={() => setView('splash')}>
          Splash
        </button>
        <button type="button" className="ghost-btn" data-active={view === 'game'} onClick={() => setView('game')}>
          Game
        </button>
        {toast ? <span>{toast}</span> : null}
      </header>
      <div className="flex-1 min-h-0 overflow-auto" key={`${view}-${rev}-${date}-${user}`}>
        {view === 'splash' ? <Splash /> : <GameApp />}
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PreviewShell />
  </StrictMode>
);
