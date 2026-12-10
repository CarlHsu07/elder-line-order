import { Plus } from 'lucide-react';
import { VENDOR_THEMES } from '../data/defaultVendors';
import type { MenuItem, OrderItem, Vendor } from '../types/order';
import { formatQuantityWithUnit, formatStepText } from '../utils/messageFormatter';

interface MenuGridProps {
  vendor: Vendor;
  cartItems: OrderItem[];
  onAddItem: (item: MenuItem) => void;
}

export function MenuGrid({ vendor, cartItems, onAddItem }: MenuGridProps) {
  const theme = VENDOR_THEMES[vendor.themeColor] ?? VENDOR_THEMES.emerald;
  const cartMap = new Map(cartItems.map((c) => [c.menuItemId, c]));

  if (vendor.items.length === 0) {
    return (
      <section className="px-4 py-6">
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-6 text-center">
          <p className="text-xl font-bold text-slate-800">這家廠商目前還沒有設定品項</p>
          <p className="mt-2 text-lg font-medium text-slate-700">
            請點右上角「⚙️ 維護菜單」新增訂貨品項
          </p>
        </div>
      </section>
    );
  }

  return (
    <section aria-label={`${vendor.name}品項選單`} className="px-4 pt-4 pb-2">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-slate-900">點選品項加入清單</h2>
        <span className="text-lg font-semibold text-slate-700">
          共 {vendor.items.length} 項
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {vendor.items.map((item) => {
          const inCart = cartMap.get(item.id);
          const step = item.step > 0 ? item.step : 1;
          const stepDisplay = formatStepText(step, item.defaultUnit);

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onAddItem(item)}
              className={`relative flex min-h-[104px] flex-col justify-between rounded-2xl border-2 p-4 text-left transition active:scale-[0.98] ${
                inCart
                  ? `${theme.cardSelectedBorder} ${theme.cardSelectedBg} shadow-md`
                  : 'border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50 shadow-xs'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[22px] leading-snug font-extrabold text-slate-950 break-words">
                  {item.name}
                </span>
                {inCart ? (
                  <span
                    className={`shrink-0 rounded-xl px-2.5 py-1 text-lg font-extrabold ${theme.badgeBg}`}
                  >
                    {formatQuantityWithUnit(inCart.quantity, inCart.unit)}
                  </span>
                ) : (
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700">
                    <Plus className="h-5 w-5" aria-hidden="true" />
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-lg font-bold text-slate-800">
                  每次 +{stepDisplay}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
