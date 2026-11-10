import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useStoreContext } from '../context/StoreContext';
import { LoadingState } from '../components/LoadingState';

export function LoginPage() {
  const { store, user, authLoading } = useStoreContext();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (authLoading) {
    return (
      <Layout>
        <LoadingState />
      </Layout>
    );
  }

  if (user && store.mode === 'demo') {
    return <Navigate to="/" replace />;
  }

  if (user && store.mode === 'supabase') {
    return <Navigate to="/" replace />;
  }

  return (
    <Layout title="Sign in">
      <section className="card animate-pop-in p-6">
        <p aria-hidden className="mb-3 text-5xl">
          🧺
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">Welcome to Pantry Pals</h1>
        <p className="mt-2 text-sm text-muted">
          Shared grocery lists that update live while you shop.
        </p>
        <form
          className="mt-4 space-y-3"
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            setError(null);
            setMessage(null);
            try {
              if (store.mode === 'demo') {
                await store.signInDemo(email.split('@')[0] || 'You');
              } else {
                const result = await store.signInWithMagicLink(email);
                setMessage(result.message);
              }
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Could not sign in');
            } finally {
              setBusy(false);
            }
          }}
        >
          <div>
            <label htmlFor="login-email" className="label">
              {store.mode === 'demo' ? 'Display name or email' : 'Email'}
            </label>
            <input
              id="login-email"
              type={store.mode === 'demo' ? 'text' : 'email'}
              className="field"
              placeholder={store.mode === 'demo' ? 'You' : 'you@example.com'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required={store.mode !== 'demo'}
            />
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy
              ? 'Working…'
              : store.mode === 'demo'
                ? 'Continue in demo mode'
                : 'Send magic link'}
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
          <p className="mt-3 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}
      </section>
    </Layout>
  );
}
