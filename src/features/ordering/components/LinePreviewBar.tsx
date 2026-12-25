import { ChevronDown, ChevronUp, Copy, Send } from 'lucide-react';
import { useState } from 'react';
import type { ToastOptions } from '../../../shared/hooks/useToast';
import type { OrderChannel, OrderItem, Vendor } from '../../../shared/types/order';
import { formatOrderMessage } from '../utils/messageFormatter';

interface LinePreviewBarProps {
  vendor: Vendor;
  cartItems: OrderItem[];
  onOrderDispatched: (channel: OrderChannel, message: string) => void;
  onQuickClear: () => void;
  onNotify: (text: string, type?: 'success' | 'error', options?: ToastOptions) => void;
}

async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      const copied = await Promise.race<boolean>([
        navigator.clipboard.writeText(text).then(() => true),
        new Promise<boolean>((resolve) => {
          window.setTimeout(() => resolve(false), 400);
        }),
      ]);
      if (copied) return true;
    }
  } catch {
    // 使用下方 textarea 降級方式複製
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function LinePreviewBar({
  vendor,
  cartItems,
  onOrderDispatched,
  onQuickClear,
  onNotify,
}: LinePreviewBarProps) {
  const [expanded, setExpanded] = useState(false);
  const message = formatOrderMessage(vendor, cartItems);
  const hasItems = cartItems.length > 0;
  const compactSummary = message.replace(/\n+/g, '、');

  const quickClearToastOptions: ToastOptions = {
    durationMs: 5000,
    actionLabel: '清空此家',
    onAction: onQuickClear,
  };

  const handleCopyOnly = async () => {
    if (!hasItems) return;
    onOrderDispatched('copy', message);
    const copied = await copyTextSafely(message);
    if (copied) {
      onNotify('✅ 已複製並記錄！請打開 LINE 貼上', 'success', quickClearToastOptions);
    } else {
      onNotify('複製失敗，請展開預覽長按手動複製', 'error');
    }
  };

  const handleSendToLine = () => {
    if (!hasItems) return;
    onOrderDispatched('line', message);
    const lineUrl = `https://line.me/R/msg/text/?${encodeURIComponent(message)}`;
    window.open(lineUrl, '_blank', 'noopener,noreferrer');
    onNotify('正在開啟 LINE...', 'success', quickClearToastOptions);
    void copyTextSafely(message).then((copied) => {
      if (copied) {
        onNotify('✅ 已記錄並準備開啟 LINE', 'success', quickClearToastOptions);
      } else {
        onNotify('已開啟 LINE（若未自動填入，請點「複製文字」貼上）', 'error');
      }
    });
  };

  return (
    <footer className="safe-area-bottom sticky bottom-0 z-30 border-t-2 border-slate-300 bg-white px-3.5 pt-2.5 shadow-[0_-6px_20px_rgba(15,23,42,0.08)]">
      {/* 預覽區展開/收合控制列 */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex min-h-[46px] w-full items-center justify-between gap-2 rounded-2xl bg-slate-100 px-3.5 py-2 text-left text-base font-extrabold text-slate-900 hover:bg-slate-200"
      >
        <span className="min-w-0 flex-1 truncate">
          {hasItems
            ? expanded
              ? `LINE 訊息預覽（${cartItems.length} 項）`
              : `預覽：${compactSummary}`
            : `請點選上方「${vendor.name}」品項`}
        </span>
        <span className="flex shrink-0 items-center gap-1 text-slate-800 whitespace-nowrap">
          <span>{expanded ? '收合' : '展開'}</span>
          {expanded ? (
            <ChevronDown className="h-5 w-5" aria-hidden="true" />
          ) : (
            <ChevronUp className="h-5 w-5" aria-hidden="true" />
          )}
        </span>
      </button>

      {/* 完整訊息預覽框 */}
      {expanded && (
        <div
          aria-live="polite"
          className="anim-expand-up mt-2 max-h-36 overflow-y-auto rounded-2xl border-2 border-slate-300 bg-slate-50 p-3"
        >
          {hasItems ? (
            <pre className="whitespace-pre-wrap break-words font-sans text-lg leading-relaxed font-bold text-slate-950">
              {message}
            </pre>
          ) : (
            <p className="text-base font-semibold text-slate-700">
              點選品項後，這裡會直接顯示要傳給「{vendor.name}」的訂貨文字（例如：木耳1斤、海茸半斤）。
            </p>
          )}
        </div>
      )}

      {/* 雙大按鈕 */}
      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={!hasItems}
          onClick={handleSendToLine}
          className={`flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl px-3 text-lg font-extrabold text-white transition duration-150 whitespace-nowrap ${
            hasItems
              ? 'bg-[#06C755] hover:bg-[#05b34c] active:scale-[0.97] active:bg-[#049c42] shadow-md'
              : 'cursor-not-allowed bg-slate-300 text-slate-600'
          }`}
        >
          <Send className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>傳送到 LINE</span>
        </button>

        <button
          type="button"
          disabled={!hasItems}
          onClick={handleCopyOnly}
          className={`flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl px-3 text-lg font-extrabold text-white transition duration-150 whitespace-nowrap ${
            hasItems
              ? 'bg-blue-800 hover:bg-blue-900 active:scale-[0.97] active:bg-blue-950 shadow-md'
              : 'cursor-not-allowed bg-slate-300 text-slate-600'
          }`}
        >
          <Copy className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>複製文字</span>
        </button>
      </div>
    </footer>
  );
}
