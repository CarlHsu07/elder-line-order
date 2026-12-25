import { Plus } from 'lucide-react';
import { VENDOR_THEMES } from '../../../shared/data/defaultVendors';
import type { MenuItem, OrderItem, Vendor } from '../../../shared/types/order';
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
      <section className="px-3.5 py-5">
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-5 text-center">
          <p className="text-lg font-bold text-slate-800">這家廠商目前還沒有設定品項</p>
          <p className="mt-1.5 text-base font-medium text-slate-700">
            請捲動至頁面最底部進入「家屬維護菜單」新增訂貨品項
          </p>
        </div>
      </section>
    );
  }

  const handleScrollToCart = () => {
    document
      .getElementById('order-cart-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section aria-label={`${vendor.name}品項選單`} className="px-3.5 pt-3.5 pb-2">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold text-slate-900">點選品項加入清單</h2>
        {cartItems.length > 0 ? (
          <button
            type="button"
            onClick={handleScrollToCart}
            className={`shrink-0 rounded-xl px-3 py-1 text-sm font-extrabold transition whitespace-nowrap ${theme.softBg}`}
          >
            看已選 ({cartItems.length}) ↓
          </button>
        ) : (
          <span className="shrink-0 text-base font-semibold text-slate-700">
            共 {vendor.items.length} 項
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {vendor.items.map((item) => {
          const inCart = cartMap.get(item.id);
          const step = item.step > 0 ? item.step : 1;
          const stepDisplay = formatStepText(step, item.defaultUnit);

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onAddItem(item)}
              className={`relative flex min-h-[96px] flex-col justify-between rounded-2xl border-2 p-3 text-left transition duration-150 active:scale-[0.96] ${
                inCart
                  ? `${theme.cardSelectedBorder} ${theme.cardSelectedBg} shadow-md`
                  : 'border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50 shadow-xs'
              }`}
            >
              <div className="flex items-start justify-between gap-1.5">
                <span className="min-w-0 flex-1 break-words text-xl leading-snug font-extrabold text-slate-950">
                  {item.name}
                </span>
                {!inCart && (
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition-colors">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </span>
                )}
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5">
                <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-sm font-bold text-slate-800 whitespace-nowrap">
                  每次 +{stepDisplay}
                </span>
                {inCart && (
                  <span
                    key={inCart.quantity}
                    className={`anim-badge-pop shrink-0 rounded-lg px-2.5 py-0.5 text-base font-extrabold whitespace-nowrap ${theme.badgeBg}`}
                  >
                    {formatQuantityWithUnit(inCart.quantity, inCart.unit)}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
