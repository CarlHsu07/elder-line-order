import { Lock, Unlock } from 'lucide-react';
import { useState } from 'react';
import type { UiScale } from '../../../shared/types/order';
import { isValidAdminPin } from '../../../shared/utils/storage';

interface PreferencesSectionProps {
  uiScale: UiScale;
  adminPin: string | null;
  onChangeUiScale: (scale: UiScale) => void;
  onUpdateAdminPin: (pin: string | null) => boolean;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

const UI_SCALE_OPTIONS: { value: UiScale; label: string; hint: string }[] = [
  { value: 'sm', label: '精巧', hint: '小螢幕推薦' },
  { value: 'md', label: '標準', hint: '預設大小' },
  { value: 'lg', label: '大字', hint: '視力加強' },
];

export function PreferencesSection({
  uiScale,
  adminPin,
  onChangeUiScale,
  onUpdateAdminPin,
  onNotify,
}: PreferencesSectionProps) {
  const [pinDraft, setPinDraft] = useState('');
  const [pinMessage, setPinMessage] = useState<string | null>(null);

  const handleSavePin = () => {
    const cleaned = pinDraft.trim();
    if (!isValidAdminPin(cleaned)) {
      setPinMessage('請輸入 4 位數字密碼（例如：1688）');
      return;
    }
    if (onUpdateAdminPin(cleaned)) {
      setPinDraft('');
      setPinMessage('已啟用 4 位數家屬密碼保護');
      onNotify('✅ 已設定家屬進入密碼', 'success');
    }
  };

  const handleClearPin = () => {
    if (onUpdateAdminPin(null)) {
      setPinDraft('');
      setPinMessage('已關閉密碼，改回「長按 2 秒」進入');
      onNotify('已關閉密碼保護', 'success');
    }
  };

  return (
    <section className="space-y-4 rounded-3xl border-2 border-slate-300 bg-white p-3.5 shadow-xs">
      <h3 className="text-lg font-extrabold text-slate-950">3. 介面大小與安全鎖</h3>

      <div>
        <p className="text-base font-bold text-slate-900">主畫面字體與按鈕大小</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {UI_SCALE_OPTIONS.map((opt) => {
            const active = uiScale === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeUiScale(opt.value)}
                aria-pressed={active}
                className={`flex min-h-[54px] flex-col items-center justify-center rounded-2xl border-2 px-2 py-1.5 transition ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                    : 'border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100'
                }`}
              >
                <span className="text-lg font-extrabold">{opt.label}</span>
                <span
                  className={`text-xs font-semibold ${
                    active ? 'text-slate-200' : 'text-slate-600'
                  }`}
                >
                  {opt.hint}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-slate-200 pt-3">
        <div className="flex items-center gap-2">
          {adminPin ? (
            <Lock className="h-5 w-5 text-emerald-700" aria-hidden="true" />
          ) : (
            <Unlock className="h-5 w-5 text-slate-700" aria-hidden="true" />
          )}
          <p className="text-base font-bold text-slate-900">
            維護入口保護：{adminPin ? '已啟用 4 位數密碼鎖' : '目前為「長按 2 秒」防誤觸'}
          </p>
        </div>
        <p className="mt-1 text-sm font-medium text-slate-700">
          可選填 4 位數字密碼，設定後需輸入密碼才可進入維護介面。
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSavePin();
          }}
          className="mt-2.5 flex flex-wrap gap-2"
        >
          <label htmlFor="admin-pin-input" className="sr-only">
            4 位數家屬密碼
          </label>
          <input
            id="admin-pin-input"
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pinDraft}
            onChange={(e) => {
              setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4));
              setPinMessage(null);
            }}
            placeholder="輸入 4 位數字"
            className="min-h-[48px] min-w-[140px] flex-1 rounded-xl border-2 border-slate-300 bg-white px-3 text-lg font-bold tracking-widest text-slate-950"
          />
          <button
            type="submit"
            className="min-h-[48px] shrink-0 rounded-xl bg-slate-900 px-4 text-base font-bold text-white hover:bg-slate-800 whitespace-nowrap"
          >
            {adminPin ? '更換密碼' : '啟用密碼'}
          </button>
          {adminPin && (
            <button
              type="button"
              onClick={handleClearPin}
              className="min-h-[48px] shrink-0 rounded-xl border-2 border-rose-300 bg-rose-50 px-3.5 text-base font-bold text-rose-800 hover:bg-rose-100 whitespace-nowrap"
            >
              關閉密碼
            </button>
          )}
        </form>

        {pinMessage && (
          <p className="mt-2 rounded-xl bg-slate-100 px-3 py-2 text-sm font-bold text-slate-900">
            {pinMessage}
          </p>
        )}
      </div>
    </section>
  );
}
