import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { LoadingState } from '../components/LoadingState';
import { useStoreContext } from '../context/StoreContext';

export function InvitePage() {
  const { listId = '', token = '' } = useParams();
  const { store, user, authLoading } = useStoreContext();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (authLoading || !user) return;
    let cancelled = false;
    (async () => {
      setJoining(true);
      setError(null);
      try {
        await store.joinListByInvite(listId, token);
        if (!cancelled) navigate(`/lists/${listId}`, { replace: true });
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not join list');
          setJoining(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authLoading, user, store, listId, token, navigate]);

  if (authLoading || (user && joining && !error)) {
    return (
      <Layout>
        <LoadingState label="Joining list…" />
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout title="Join a list">
        <section className="card animate-pop-in p-6">
          <p aria-hidden className="mb-3 text-5xl">
            💌
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">You&apos;re invited</h1>
          <p className="mt-2 text-sm text-muted">
            Sign in to join this shared grocery list.
            {store.mode === 'demo'
              ? ' Demo mode signs you in locally, no email needed.'
              : ' We will email you a magic link.'}
          </p>
          <form
            className="mt-4 space-y-3"
            onSubmit={async (event) => {
              event.preventDefault();
              setMessage(null);
              setError(null);
              try {
                if (store.mode === 'demo') {
                  await store.signInWithMagicLink(email || 'friend@example.com');
                } else {
                  const result = await store.signInWithMagicLink(email);
                  setMessage(result.message);
                }
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Could not sign in');
              }
            }}
          >
            <div>
              <label htmlFor="invite-email" className="label">
                Email
              </label>
              <input
                id="invite-email"
                type="email"
                required={store.mode !== 'demo'}
                className="field"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-primary w-full">
              {store.mode === 'demo' ? 'Continue' : 'Send magic link'}
            </button>
          </form>
          {message ? (
            <p
              className="mt-3 rounded-xl bg-brand-soft px-3 py-2 text-sm text-brand-ink"
              role="status"
            >
              {message}
            </p>
          ) : null}
          {error ? (
            <p
              className="mt-3 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger"
              role="alert"
            >
              {error}
            </p>
          ) : null}
        </section>
      </Layout>
    );
  }

  return (
    <Layout title="Invite">
      <div className="card animate-pop-in p-6">
        {error ? (
          <>
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
            <Link to="/" className="btn-primary mt-4">
              Back to my lists
            </Link>
          </>
        ) : (
          <LoadingState label="Joining list…" />
        )}
      </div>
    </Layout>
  );
}
