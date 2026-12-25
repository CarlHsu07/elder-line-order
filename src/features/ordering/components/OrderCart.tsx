import { Check, History, Minus, Plus, Trash2 } from 'lucide-react';
import { VENDOR_THEMES } from '../../../shared/data/defaultVendors';
import type { OrderItem, Vendor } from '../../../shared/types/order';
import { formatOrderLine, formatQuantityWithUnit, formatStepText } from '../utils/messageFormatter';

interface OrderCartProps {
  vendor: Vendor;
  cartItems: OrderItem[];
  lastOrderItems: OrderItem[];
  onAdjustQuantity: (menuItemId: string, delta: number) => void;
  onRemoveItem: (menuItemId: string) => void;
  onToggleTag: (menuItemId: string, tag: string) => void;
  onRequestClear: () => void;
  onRestoreLastOrder: () => void;
}

export function OrderCart({
  vendor,
  cartItems,
  lastOrderItems,
  onAdjustQuantity,
  onRemoveItem,
  onToggleTag,
  onRequestClear,
  onRestoreLastOrder,
}: OrderCartProps) {
  const theme = VENDOR_THEMES[vendor.themeColor] ?? VENDOR_THEMES.emerald;
  const menuMap = new Map(vendor.items.map((item) => [item.id, item]));
  const lastOrderPreview = lastOrderItems.map((item) => formatOrderLine(item)).join('、');

  return (
    <section
      id="order-cart-section"
      aria-label="已選訂貨清單"
      className="scroll-mt-3 px-3.5 pt-4 pb-4"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold text-slate-900">
          已選清單（{cartItems.length} 項）
        </h2>
        {cartItems.length > 0 && (
          <button
            type="button"
            onClick={onRequestClear}
            className="flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl border-2 border-rose-300 bg-rose-50 px-3 text-base font-bold text-rose-800 transition hover:bg-rose-100 active:bg-rose-200 whitespace-nowrap"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>清空此家</span>
          </button>
        )}
      </div>

      {cartItems.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-5 text-center">
          <p className="text-lg font-bold text-slate-800">目前尚未點選品項</p>
          <p className="mt-1 text-base font-medium text-slate-700">
            點擊上方品項卡片，就會自動加入這裡
          </p>

          {lastOrderItems.length > 0 && (
            <div className="mt-4 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={onRestoreLastOrder}
                className={`flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-4 text-lg font-extrabold shadow-xs transition ${theme.buttonBg} ${theme.buttonHover}`}
              >
                <History className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>帶入上次訂購清單（{lastOrderItems.length} 項）</span>
              </button>
              <p className="mt-1.5 truncate text-sm font-semibold text-slate-700">
                上次內容：{lastOrderPreview}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {cartItems.map((item) => {
            const menuInfo = menuMap.get(item.menuItemId);
            const quickTags = menuInfo?.quickTags ?? [];
            const step = item.step > 0 ? item.step : 1;
            const stepLabel = formatStepText(step);
            const showPlusOne = step < 1 - 0.001;
            const atMinimum = item.quantity <= step + 0.001;

            return (
              <div
                key={item.menuItemId}
                className="anim-item-in rounded-2xl border-2 border-slate-300 bg-white p-3.5 shadow-xs"
              >
                {/* 第 1 列：菜名 + 目前數量標籤 + 獨立紅色刪除按鈕 */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="break-words text-xl font-extrabold text-slate-950">
                      {item.name}
                    </span>
                    <span
                      key={item.quantity}
                      className={`anim-badge-pop shrink-0 rounded-xl px-2.5 py-0.5 text-lg font-extrabold whitespace-nowrap ${theme.softBg}`}
                    >
                      {formatQuantityWithUnit(item.quantity, item.unit)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.menuItemId)}
                    aria-label={`刪除 ${item.name}`}
                    className="flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl border-2 border-rose-300 bg-rose-50 px-3 text-base font-extrabold text-rose-800 transition duration-150 hover:bg-rose-100 active:scale-95 active:bg-rose-200 whitespace-nowrap"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>刪除</span>
                  </button>
                </div>

                {/* 第 2 列：等寬 CSS Grid 數量控制列（方案 A：最小值停用 [-]） */}
                <div className={`mt-3 grid gap-2 ${showPlusOne ? 'grid-cols-3' : 'grid-cols-2'}`}>
                  <button
                    type="button"
                    disabled={atMinimum}
                    onClick={() => onAdjustQuantity(item.menuItemId, -step)}
                    aria-label={`${item.name} 減少 ${stepLabel}`}
                    className={`flex min-h-[50px] items-center justify-center gap-1 rounded-2xl border-2 px-2 text-lg font-extrabold transition duration-150 whitespace-nowrap ${
                      atMinimum
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                        : 'border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200 active:scale-95 active:bg-slate-300'
                    }`}
                  >
                    <Minus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{stepLabel}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onAdjustQuantity(item.menuItemId, step)}
                    aria-label={`${item.name} 增加 ${stepLabel}`}
                    className={`flex min-h-[50px] items-center justify-center gap-1 rounded-2xl px-2 text-lg font-extrabold transition duration-150 active:scale-95 whitespace-nowrap ${theme.buttonBg} ${theme.buttonHover}`}
                  >
                    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{stepLabel}</span>
                  </button>

                  {showPlusOne && (
                    <button
                      type="button"
                      onClick={() => onAdjustQuantity(item.menuItemId, 1)}
                      aria-label={`${item.name} 增加 1`}
                      className="flex min-h-[50px] items-center justify-center gap-1 rounded-2xl border-2 border-slate-800 bg-slate-800 px-2 text-lg font-extrabold text-white transition duration-150 hover:bg-slate-900 active:scale-95 active:bg-black whitespace-nowrap"
                    >
                      <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>1</span>
                    </button>
                  )}
                </div>

                {/* 第 3 列：免打字快捷備註列 */}
                {quickTags.length > 0 && (
                  <div className="mt-3 border-t border-slate-200 pt-2.5">
                    <p className="mb-1.5 text-base font-bold text-slate-800">備註（點選即可）：</p>
                    <div className="flex flex-wrap gap-2">
                      {quickTags.map((tag) => {
                        const selected = item.selectedTags.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => onToggleTag(item.menuItemId, tag)}
                            aria-pressed={selected}
                            className={`flex min-h-[46px] items-center gap-1.5 rounded-full border-2 px-3.5 text-base font-bold transition duration-150 active:scale-95 ${
                              selected
                                ? `${theme.buttonBg} border-transparent shadow-xs`
                                : 'border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100'
                            }`}
                          >
                            {selected && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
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
