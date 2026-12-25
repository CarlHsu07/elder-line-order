import { ArrowDown, ArrowUp, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { VENDOR_EMOJI_OPTIONS, VENDOR_THEMES } from '../../../shared/data/defaultVendors';
import type { ThemeColor, Vendor } from '../../../shared/types/order';
import { moveArrayItem } from '../../../shared/utils/array';
import { createId } from '../../../shared/utils/id';

interface VendorDraft {
  id?: string;
  name: string;
  icon: string;
  themeColor: ThemeColor;
  headerTemplate: string;
  footerTemplate: string;
}

interface VendorManagerProps {
  vendors: Vendor[];
  selectedVendorId: string;
  onSelectVendor: (vendorId: string) => void;
  onSaveVendors: (nextVendors: Vendor[], notifyText?: string, selectVendorId?: string) => void;
  onRequestDeleteVendor: (vendor: Vendor) => void;
}

const THEME_COLOR_KEYS: ThemeColor[] = ['emerald', 'rose', 'amber', 'blue', 'purple'];

export function VendorManager({
  vendors,
  selectedVendorId,
  onSelectVendor,
  onSaveVendors,
  onRequestDeleteVendor,
}: VendorManagerProps) {
  const [vendorDraft, setVendorDraft] = useState<VendorDraft | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const handleStartNewVendor = () => {
    setFormError(null);
    setVendorDraft({
      name: '',
      icon: '🏪',
      themeColor: 'emerald',
      headerTemplate: '',
      footerTemplate: '',
    });
  };

  const handleStartEditVendor = (vendor: Vendor) => {
    setFormError(null);
    setVendorDraft({
      id: vendor.id,
      name: vendor.name,
      icon: vendor.icon || '🏪',
      themeColor: vendor.themeColor,
      headerTemplate: vendor.headerTemplate ?? '',
      footerTemplate: vendor.footerTemplate ?? '',
    });
  };

  const handleSaveVendor = () => {
    if (!vendorDraft) return;
    const trimmedName = vendorDraft.name.trim();
    if (!trimmedName) {
      setFormError('請輸入廠商名稱（例如：山珍香菇行）');
      return;
    }

    if (vendorDraft.id) {
      const nextVendors = vendors.map((v) =>
        v.id === vendorDraft.id
          ? {
              ...v,
              name: trimmedName,
              icon: vendorDraft.icon || '🏪',
              themeColor: vendorDraft.themeColor,
              headerTemplate: vendorDraft.headerTemplate.trim(),
              footerTemplate: vendorDraft.footerTemplate.trim(),
            }
          : v,
      );
      onSaveVendors(nextVendors, `已儲存廠商「${trimmedName}」`);
    } else {
      const newVendor: Vendor = {
        id: createId('vendor'),
        name: trimmedName,
        icon: vendorDraft.icon || '🏪',
        themeColor: vendorDraft.themeColor,
        headerTemplate: vendorDraft.headerTemplate.trim(),
        footerTemplate: vendorDraft.footerTemplate.trim(),
        items: [],
      };
      onSaveVendors([...vendors, newVendor], `已新增廠商「${trimmedName}」`, newVendor.id);
    }

    setVendorDraft(null);
    setFormError(null);
  };

  const handleMoveVendor = (vendorId: string, direction: -1 | 1) => {
    const index = vendors.findIndex((v) => v.id === vendorId);
    const nextVendors = moveArrayItem(vendors, index, direction);
    if (nextVendors !== vendors) {
      onSaveVendors(nextVendors);
    }
  };

  return (
    <section className="rounded-3xl border-2 border-slate-300 bg-white p-3.5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-extrabold text-slate-950">1. 選擇或管理廠商</h3>
        <button
          type="button"
          onClick={handleStartNewVendor}
          className="flex min-h-[46px] shrink-0 items-center gap-1 rounded-2xl bg-emerald-700 px-3.5 text-base font-bold text-white hover:bg-emerald-800 whitespace-nowrap"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          <span>新增廠商</span>
        </button>
      </div>

      <div className="mt-3 space-y-2.5">
        {vendors.map((vendor, index) => {
          const isSelected = selectedVendorId === vendor.id;
          const theme = VENDOR_THEMES[vendor.themeColor] ?? VENDOR_THEMES.emerald;
          return (
            <div
              key={vendor.id}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 p-3 ${
                isSelected
                  ? `${theme.cardSelectedBorder} ${theme.cardSelectedBg}`
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setVendorDraft(null);
                  setFormError(null);
                  onSelectVendor(vendor.id);
                }}
                className="flex min-h-[48px] min-w-[140px] flex-1 items-center gap-2 text-left"
              >
                <span className="shrink-0 text-2xl">{vendor.icon || '🏪'}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-lg font-extrabold text-slate-950">
                    {vendor.name}
                  </div>
                  <div className="text-sm font-semibold text-slate-700">
                    {vendor.items.length} 個品項
                  </div>
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => handleMoveVendor(vendor.id, -1)}
                  aria-label={`將 ${vendor.name} 往上移`}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 disabled:opacity-40"
                >
                  <ArrowUp className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  disabled={index === vendors.length - 1}
                  onClick={() => handleMoveVendor(vendor.id, 1)}
                  aria-label={`將 ${vendor.name} 往下移`}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 disabled:opacity-40"
                >
                  <ArrowDown className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStartEditVendor(vendor)}
                  aria-label={`編輯 ${vendor.name}`}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-blue-800 hover:bg-blue-50"
                >
                  <Pencil className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  disabled={vendors.length <= 1}
                  onClick={() => onRequestDeleteVendor(vendor)}
                  aria-label={`刪除 ${vendor.name}`}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-rose-300 bg-rose-50 text-rose-700 disabled:opacity-40"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {vendorDraft && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSaveVendor();
          }}
          className="mt-4 space-y-4 rounded-2xl border-2 border-emerald-600 bg-emerald-50/70 p-3.5"
        >
          <h4 className="text-lg font-extrabold text-slate-950">
            {vendorDraft.id ? '編輯廠商資料' : '新增廠商'}
          </h4>

          <div>
            <label htmlFor="vendor-name-input" className="block text-base font-bold text-slate-900">
              廠商名稱
            </label>
            <input
              id="vendor-name-input"
              type="text"
              value={vendorDraft.name}
              onChange={(e) => setVendorDraft({ ...vendorDraft, name: e.target.value })}
              placeholder="例如：山珍香菇行"
              className="mt-1.5 min-h-[48px] w-full rounded-xl border-2 border-slate-300 bg-white px-3 text-lg font-bold text-slate-950"
            />
          </div>

          <div>
            <p className="block text-base font-bold text-slate-900">圖示</p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {VENDOR_EMOJI_OPTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setVendorDraft({ ...vendorDraft, icon: emoji })}
                  className={`flex h-12 w-12 items-center justify-center rounded-xl border-2 text-2xl ${
                    vendorDraft.icon === emoji
                      ? 'border-slate-900 bg-white shadow-sm'
                      : 'border-slate-300 bg-slate-100'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="block text-base font-bold text-slate-900">識別色</p>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {THEME_COLOR_KEYS.map((colorKey) => {
                const t = VENDOR_THEMES[colorKey];
                const active = vendorDraft.themeColor === colorKey;
                return (
                  <button
                    key={colorKey}
                    type="button"
                    onClick={() => setVendorDraft({ ...vendorDraft, themeColor: colorKey })}
                    className={`flex min-h-[48px] items-center gap-2 rounded-xl border-2 px-3 text-base font-bold ${
                      active
                        ? 'border-slate-900 bg-white text-slate-950 shadow-sm'
                        : 'border-slate-300 bg-slate-100 text-slate-800'
                    }`}
                  >
                    <span className={`h-3.5 w-3.5 shrink-0 rounded-full ${t.dotColor}`} />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <details className="rounded-xl border border-slate-300 bg-white p-3">
            <summary className="cursor-pointer text-base font-bold text-slate-800">
              選填：自訂開頭 / 結尾文字（預設空白）
            </summary>
            <div className="mt-3 space-y-3">
              <div>
                <label
                  htmlFor="vendor-header-template-input"
                  className="block text-sm font-bold text-slate-800"
                >
                  開頭文字（選填）
                </label>
                <input
                  id="vendor-header-template-input"
                  type="text"
                  value={vendorDraft.headerTemplate}
                  onChange={(e) =>
                    setVendorDraft({ ...vendorDraft, headerTemplate: e.target.value })
                  }
                  placeholder="留白則直接列出訂貨項目"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-base text-slate-950"
                />
              </div>
              <div>
                <label
                  htmlFor="vendor-footer-template-input"
                  className="block text-sm font-bold text-slate-800"
                >
                  結尾文字（選填）
                </label>
                <input
                  id="vendor-footer-template-input"
                  type="text"
                  value={vendorDraft.footerTemplate}
                  onChange={(e) =>
                    setVendorDraft({ ...vendorDraft, footerTemplate: e.target.value })
                  }
                  placeholder="留白則直接列出訂貨項目"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-base text-slate-950"
                />
              </div>
            </div>
          </details>

          {formError && (
            <p className="rounded-xl bg-rose-100 px-3 py-2 text-base font-bold text-rose-800">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setVendorDraft(null);
                setFormError(null);
              }}
              className="min-h-[48px] rounded-xl border-2 border-slate-300 bg-white text-base font-bold text-slate-800"
            >
              取消
            </button>
            <button
              type="submit"
              className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 text-base font-bold text-white hover:bg-emerald-800"
            >
              <Save className="h-5 w-5" />
              <span>儲存廠商</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
