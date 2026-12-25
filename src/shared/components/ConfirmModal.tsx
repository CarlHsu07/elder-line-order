import { AlertTriangle } from 'lucide-react';
import { useRef } from 'react';
import { useModalA11y } from '../hooks/useModalA11y';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmText = '確定',
  cancelText = '取消',
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useModalA11y(open, onCancel, dialogRef);

  if (!open) return null;

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="anim-fade-in fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs outline-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="anim-modal-pop w-full max-w-md rounded-3xl border-2 border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
              danger ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
            }`}
          >
            <AlertTriangle className="h-7 w-7" aria-hidden="true" />
          </div>
          <div className="flex-1">
            <h2 id="confirm-modal-title" className="text-2xl font-extrabold text-slate-900">
              {title}
            </h2>
            <p className="mt-2 text-lg leading-relaxed font-medium text-slate-700">{message}</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[54px] rounded-2xl border-2 border-slate-300 bg-slate-100 px-4 text-xl font-bold text-slate-800 transition hover:bg-slate-200 active:bg-slate-300"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[54px] rounded-2xl px-4 text-xl font-bold text-white transition ${
              danger
                ? 'bg-rose-600 hover:bg-rose-700 active:bg-rose-800'
                : 'bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900'
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
