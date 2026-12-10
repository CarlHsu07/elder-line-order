import { Check, Minus, Plus, Trash2 } from 'lucide-react';
import { VENDOR_THEMES } from '../data/defaultVendors';
import type { OrderItem, Vendor } from '../types/order';
import { formatQuantityWithUnit, formatStepText } from '../utils/messageFormatter';

interface OrderCartProps {
  vendor: Vendor;
  cartItems: OrderItem[];
  onAdjustQuantity: (menuItemId: string, delta: number) => void;
  onToggleTag: (menuItemId: string, tag: string) => void;
  onRequestClear: () => void;
}

export function OrderCart({
  vendor,
  cartItems,
  onAdjustQuantity,
  onToggleTag,
  onRequestClear,
}: OrderCartProps) {
  const theme = VENDOR_THEMES[vendor.themeColor] ?? VENDOR_THEMES.emerald;
  const menuMap = new Map(vendor.items.map((item) => [item.id, item]));

  return (
    <section aria-label="已選訂貨清單" className="px-4 pt-5 pb-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold text-slate-900">
          已選清單（{cartItems.length} 項）
        </h2>
        {cartItems.length > 0 && (
          <button
            type="button"
            onClick={onRequestClear}
            className="flex min-h-[52px] items-center gap-1.5 rounded-2xl border-2 border-rose-300 bg-rose-50 px-4 text-lg font-bold text-rose-800 transition hover:bg-rose-100 active:bg-rose-200"
          >
            <Trash2 className="h-5 w-5" aria-hidden="true" />
            <span>清空此家</span>
          </button>
        )}
      </div>

      {cartItems.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-6 text-center">
          <p className="text-xl font-bold text-slate-800">目前尚未點選品項</p>
          <p className="mt-1 text-lg font-medium text-slate-700">
            點擊上方品項卡片，就會自動加入這裡
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {cartItems.map((item) => {
            const menuInfo = menuMap.get(item.menuItemId);
            const quickTags = menuInfo?.quickTags ?? [];
            const step = item.step > 0 ? item.step : 1;
            const stepLabel = formatStepText(step);
            const showPlusOne = Math.abs(step - 1) > 0.001;

            return (
              <div
                key={item.menuItemId}
                className="rounded-2xl border-2 border-slate-300 bg-white p-4 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[22px] font-extrabold text-slate-950">{item.name}</span>
                  <span className={`rounded-xl px-3 py-1 text-xl font-extrabold ${theme.softBg}`}>
                    {formatQuantityWithUnit(item.quantity, item.unit)}
                  </span>
                </div>

                {/* 數量控制列 */}
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onAdjustQuantity(item.menuItemId, -step)}
                    aria-label={`${item.name} 減少 ${stepLabel}`}
                    className="flex min-h-[54px] min-w-[74px] flex-1 items-center justify-center gap-1 rounded-2xl border-2 border-slate-300 bg-slate-100 px-3 text-xl font-extrabold text-slate-900 transition hover:bg-slate-200 active:bg-slate-300"
                  >
                    <Minus className="h-5 w-5" aria-hidden="true" />
                    <span>{stepLabel}</span>
                  </button>

                  <div className="flex min-h-[54px] min-w-[96px] items-center justify-center rounded-2xl border-2 border-slate-200 bg-slate-50 px-3 text-2xl font-extrabold text-slate-950">
                    {formatQuantityWithUnit(item.quantity, item.unit)}
                  </div>

                  <button
                    type="button"
                    onClick={() => onAdjustQuantity(item.menuItemId, step)}
                    aria-label={`${item.name} 增加 ${stepLabel}`}
                    className={`flex min-h-[54px] min-w-[74px] flex-1 items-center justify-center gap-1 rounded-2xl px-3 text-xl font-extrabold transition ${theme.buttonBg} ${theme.buttonHover}`}
                  >
                    <Plus className="h-5 w-5" aria-hidden="true" />
                    <span>{stepLabel}</span>
                  </button>

                  {showPlusOne && (
                    <button
                      type="button"
                      onClick={() => onAdjustQuantity(item.menuItemId, 1)}
                      aria-label={`${item.name} 增加 1`}
                      className="flex min-h-[54px] min-w-[68px] items-center justify-center gap-1 rounded-2xl border-2 border-slate-800 bg-slate-800 px-3 text-xl font-extrabold text-white transition hover:bg-slate-900 active:bg-black"
                    >
                      <Plus className="h-5 w-5" aria-hidden="true" />
                      <span>1</span>
                    </button>
                  )}
                </div>

                {/* 免打字快捷備註列 */}
                {quickTags.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-200">
                    <p className="mb-2 text-lg font-bold text-slate-800">備註（點選即可）：</p>
                    <div className="flex flex-wrap gap-2.5">
                      {quickTags.map((tag) => {
                        const selected = item.selectedTags.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => onToggleTag(item.menuItemId, tag)}
                            aria-pressed={selected}
                            className={`flex min-h-[52px] items-center gap-1.5 rounded-full border-2 px-4 text-lg font-bold transition ${
                              selected
                                ? `${theme.buttonBg} border-transparent shadow-xs`
                                : 'border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100'
                            }`}
                          >
                            {selected && <Check className="h-5 w-5" aria-hidden="true" />}
                            <span>{tag}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
