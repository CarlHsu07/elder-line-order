import type { ToastState } from '../hooks/useToast';

interface ToastBannerProps {
  toast: ToastState | null;
}

export function ToastBanner({ toast }: ToastBannerProps) {
  if (!toast) return null;

  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className={`anim-toast-in pointer-events-none fixed top-20 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl px-4 py-3 text-lg font-extrabold text-white shadow-xl ${
        toast.type === 'error' ? 'bg-rose-700' : 'bg-slate-900'
      }`}
    >
      <span className="min-w-0 flex-1 break-words text-center">{toast.text}</span>
      {toast.actionLabel && toast.onAction && (
        <button
          type="button"
          onClick={toast.onAction}
          className="pointer-events-auto shrink-0 rounded-xl bg-amber-400 px-3.5 py-1.5 text-base font-extrabold text-slate-950 transition duration-150 hover:bg-amber-300 active:scale-95 active:bg-amber-500 whitespace-nowrap"
        >
          {toast.actionLabel}
        </button>
      )}
    </div>
  );
}
