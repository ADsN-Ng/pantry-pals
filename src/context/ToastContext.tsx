import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Icon } from '../components/Icon';

export type ToastOptions = {
  message: string;
  actionLabel?: string;
  onAction?: () => void | Promise<void>;
  durationMs?: number;
};

type ToastState = ToastOptions & { id: number };

type ToastContextValue = { show: (toast: ToastOptions) => void; dismiss: () => void };

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const nextId = useRef(1);

  const dismiss = useCallback(() => setToast(null), []);
  const show = useCallback((options: ToastOptions) => {
    setToast({ ...options, id: nextId.current++ });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(dismiss, toast.durationMs ?? 5000);
    return () => window.clearTimeout(timer);
  }, [toast, dismiss]);

  const value = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 top-20 z-40 flex justify-center px-4"
        role="status"
        aria-live="polite"
      >
        {toast ? (
          <div
            key={toast.id}
            className="pointer-events-auto flex w-full max-w-md animate-slide-up items-center gap-3 rounded-2xl bg-[#14201a] px-4 py-2 text-sm font-medium text-white shadow-card ring-1 ring-white/10"
          >
            <span className="flex-1 py-2">{toast.message}</span>
            {toast.actionLabel && toast.onAction ? (
              <button
                type="button"
                className="inline-flex min-h-11 items-center gap-1 rounded-xl px-3 font-bold text-brand-300 hover:bg-white/10"
                onClick={() => {
                  const action = toast.onAction;
                  dismiss();
                  void action?.();
                }}
              >
                <Icon name="undo" className="h-4 w-4" />
                {toast.actionLabel}
              </button>
            ) : null}
            <button
              type="button"
              aria-label="Dismiss"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-white/70 hover:bg-white/10"
              onClick={dismiss}
            >
              ×
            </button>
          </div>
        ) : null}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
