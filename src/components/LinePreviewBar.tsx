import { ChevronDown, ChevronUp, Copy, Send } from 'lucide-react';
import { useState } from 'react';
import type { OrderItem, Vendor } from '../types/order';
import { formatOrderMessage } from '../utils/messageFormatter';

interface LinePreviewBarProps {
  vendor: Vendor;
  cartItems: OrderItem[];
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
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

export function LinePreviewBar({ vendor, cartItems, onNotify }: LinePreviewBarProps) {
  const [expanded, setExpanded] = useState(true);
  const message = formatOrderMessage(vendor, cartItems);
  const hasItems = cartItems.length > 0;

  const handleCopyOnly = async () => {
    if (!hasItems) return;
    const copied = await copyTextSafely(message);
    if (copied) {
      onNotify('✅ 已複製！請打開 LINE 貼上', 'success');
    } else {
      onNotify('複製失敗，請長按預覽文字手動複製', 'error');
    }
  };

  const handleSendToLine = async () => {
    if (!hasItems) return;
    await copyTextSafely(message);
    onNotify('✅ 已複製並準備開啟 LINE', 'success');
    const lineUrl = `https://line.me/R/msg/text/?${encodeURIComponent(message)}`;
    window.open(lineUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <footer className="sticky bottom-0 z-30 border-t-2 border-slate-300 bg-white px-4 pt-3 pb-4 shadow-[0_-6px_20px_rgba(15,23,42,0.08)]">
      {/* 預覽區展開/收合控制列 */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex min-h-[52px] w-full items-center justify-between rounded-2xl bg-slate-100 px-4 py-2 text-left text-lg font-extrabold text-slate-900 hover:bg-slate-200"
      >
        <span>
          {hasItems
            ? `LINE 訊息預覽（${cartItems.length} 項）`
            : '請先點選上方品項加入清單'}
        </span>
        <span className="flex items-center gap-1 text-slate-800">
          <span>{expanded ? '收合' : '展開'}</span>
          {expanded ? (
            <ChevronDown className="h-6 w-6" aria-hidden="true" />
          ) : (
            <ChevronUp className="h-6 w-6" aria-hidden="true" />
          )}
        </span>
      </button>

      {/* 完整訊息預覽框 */}
      {expanded && (
        <div
          aria-live="polite"
          className="mt-2.5 max-h-44 overflow-y-auto rounded-2xl border-2 border-slate-300 bg-slate-50 p-3.5"
        >
          {hasItems ? (
            <pre className="whitespace-pre-wrap break-words font-sans text-xl leading-relaxed font-bold text-slate-950">
              {message}
            </pre>
          ) : (
            <p className="text-lg font-semibold text-slate-700">
              點選品項後，這裡會直接顯示要傳給「{vendor.name}」的訂貨文字（例如：木耳1斤、海茸半斤）。
            </p>
          )}
        </div>
      )}

      {/* 雙大按鈕 */}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={!hasItems}
          onClick={handleSendToLine}
          className={`flex min-h-[56px] items-center justify-center gap-2 rounded-2xl px-3 text-xl font-extrabold text-white transition ${
            hasItems
              ? 'bg-[#06C755] hover:bg-[#05b34c] active:bg-[#049c42] shadow-md'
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
          className={`flex min-h-[56px] items-center justify-center gap-2 rounded-2xl px-3 text-xl font-extrabold text-white transition ${
            hasItems
              ? 'bg-blue-800 hover:bg-blue-900 active:bg-blue-950 shadow-md'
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
