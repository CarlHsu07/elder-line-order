import { Check } from 'lucide-react';
import { VENDOR_THEMES } from '../../../shared/data/defaultVendors';
import type { OrderItem, Vendor } from '../../../shared/types/order';

interface VendorTabsProps {
  vendors: Vendor[];
  activeVendorId: string;
  carts: Record<string, OrderItem[]>;
  sentTodayVendorIds: ReadonlySet<string>;
  onSelectVendor: (vendorId: string) => void;
}

export function VendorTabs({
  vendors,
  activeVendorId,
  carts,
  sentTodayVendorIds,
  onSelectVendor,
}: VendorTabsProps) {
  return (
    <nav aria-label="廠商切換列" className="border-b-2 border-slate-200 bg-white px-3 py-2.5">
      <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-0.5">
        {vendors.map((vendor) => {
          const isActive = vendor.id === activeVendorId;
          const theme = VENDOR_THEMES[vendor.themeColor] ?? VENDOR_THEMES.emerald;
          const count = carts[vendor.id]?.length ?? 0;
          const sentToday = sentTodayVendorIds.has(vendor.id);

          return (
            <button
              key={vendor.id}
              type="button"
              onClick={() => onSelectVendor(vendor.id)}
              aria-pressed={isActive}
              className={`relative flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-2xl border-2 px-3.5 py-2 text-lg font-bold transition duration-150 active:scale-95 ${
                isActive
                  ? theme.tabActive
                  : 'border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100 active:bg-slate-200'
              }`}
            >
              <span className="text-xl leading-none" aria-hidden="true">
                {vendor.icon || '🏪'}
              </span>
              <span className="whitespace-nowrap">{vendor.name}</span>
              {sentToday && (
                <span
                  aria-label="今日已訂"
                  className={`anim-badge-pop inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-extrabold whitespace-nowrap ${
                    isActive
                      ? 'bg-white text-emerald-800'
                      : 'border border-emerald-300 bg-emerald-100 text-emerald-900'
                  }`}
                >
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>已訂</span>
                </span>
              )}
              {count > 0 && (
                <span
                  key={count}
                  className={`anim-badge-pop ml-0.5 inline-flex h-[26px] min-w-[26px] items-center justify-center rounded-full px-1.5 text-sm font-extrabold ${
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
