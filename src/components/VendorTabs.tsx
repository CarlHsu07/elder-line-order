import { VENDOR_THEMES } from '../data/defaultVendors';
import type { OrderItem, Vendor } from '../types/order';

interface VendorTabsProps {
  vendors: Vendor[];
  activeVendorId: string;
  carts: Record<string, OrderItem[]>;
  onSelectVendor: (vendorId: string) => void;
}

export function VendorTabs({
  vendors,
  activeVendorId,
  carts,
  onSelectVendor,
}: VendorTabsProps) {
  return (
    <nav aria-label="廠商切換列" className="bg-white border-b-2 border-slate-200 px-3 py-3">
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
        {vendors.map((vendor) => {
          const isActive = vendor.id === activeVendorId;
          const theme = VENDOR_THEMES[vendor.themeColor] ?? VENDOR_THEMES.emerald;
          const count = carts[vendor.id]?.length ?? 0;

          return (
            <button
              key={vendor.id}
              type="button"
              onClick={() => onSelectVendor(vendor.id)}
              aria-pressed={isActive}
              className={`relative flex min-h-[56px] shrink-0 items-center gap-2 rounded-2xl border-2 px-4 py-2.5 text-xl font-bold transition ${
                isActive
                  ? theme.tabActive
                  : 'border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100 active:bg-slate-200'
              }`}
            >
              <span className="text-2xl leading-none" aria-hidden="true">
                {vendor.icon || '🏪'}
              </span>
              <span className="whitespace-nowrap">{vendor.name}</span>
              {count > 0 && (
                <span
                  className={`ml-1 inline-flex min-w-[30px] h-[30px] items-center justify-center rounded-full px-2 text-lg font-extrabold ${
                    isActive ? 'bg-white text-slate-900' : 'bg-rose-600 text-white'
                  }`}
                  aria-label={`已選 ${count} 項`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
