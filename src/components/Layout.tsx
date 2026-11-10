import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useStoreContext } from '../context/StoreContext';
import { initials } from '../lib/format';
import { Icon } from './Icon';
import { SyncIndicator } from './SyncIndicator';

export function Layout({
  children,
  title,
  backTo,
  actions,
  bottomBar,
}: {
  children: ReactNode;
  title?: string;
  /** Show a back arrow linking here instead of the logo. */
  backTo?: string;
  actions?: ReactNode;
  /** Pinned to the bottom of the screen, e.g. the add-item bar. */
  bottomBar?: ReactNode;
}) {
  const { store, user } = useStoreContext();

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-line/70 bg-canvas/85 backdrop-blur-md supports-[backdrop-filter]:bg-canvas/70">
        <div className="mx-auto flex h-16 w-full max-w-lg items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-2">
            {backTo ? (
              <Link
                to={backTo}
                className="-ml-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-surface-2 hover:text-ink"
                aria-label="Back to my lists"
              >
                <Icon name="back" className="h-6 w-6" />
              </Link>
            ) : (
              <Link
                to="/"
                className="inline-flex shrink-0 items-center no-underline"
                aria-label="Pantry Pals home"
              >
                <span
                  aria-hidden
                  className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 text-xl shadow-sm"
                >
                  🧺
                </span>
              </Link>
            )}
            <div className="min-w-0">
              <p className="truncate text-lg font-extrabold tracking-tight text-ink">
                {title ?? 'Pantry Pals'}
              </p>
              {store.mode === 'demo' && (
                <p className="-mt-0.5 truncate text-xs font-medium text-warn">
                  Demo mode · saved in this browser
                </p>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <SyncIndicator />
            {actions}
            {user && (
              <span
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand-ink"
                title={`${user.displayName} (${user.email})`}
                aria-label={`Signed in as ${user.displayName}`}
                role="img"
              >
                {initials(user.displayName)}
              </span>
            )}
          </div>
        </div>
      </header>
      <main
        id="main"
        className={`mx-auto w-full max-w-lg flex-1 px-4 pt-5 ${bottomBar ? 'pb-56' : 'pb-12'}`}
      >
        {children}
      </main>
      {bottomBar ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 shadow-bar backdrop-blur-md">
          <div className="mx-auto w-full max-w-lg px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {bottomBar}
          </div>
        </div>
      ) : null}
    </div>
  );
}
