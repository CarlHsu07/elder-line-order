import {
  ArrowDown,
  ArrowUp,
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import {
  COMMON_STEPS,
  COMMON_UNITS,
  VENDOR_EMOJI_OPTIONS,
  VENDOR_THEMES,
} from '../data/defaultVendors';
import type { AppDatabase, MenuItem, ThemeColor, Vendor } from '../types/order';
import { formatQuantityWithUnit, formatStepText } from '../utils/messageFormatter';
import { exportDatabaseToJson, parseAndValidateDatabaseJson } from '../utils/storage';
import { ConfirmModal } from './ConfirmModal';

interface AdminModalProps {
  open: boolean;
  database: AppDatabase;
  initialVendorId?: string;
  onClose: () => void;
  onUpdateDatabase: (nextDb: AppDatabase) => void;
  onResetDefaults: () => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

interface ItemDraft {
  id?: string;
  name: string;
  defaultUnit: string;
  stepInput: string;
  quickTagsInput: string;
}

interface VendorDraft {
  id?: string;
  name: string;
  icon: string;
  themeColor: ThemeColor;
  headerTemplate: string;
  footerTemplate: string;
}

type ConfirmState =
  | { kind: 'deleteVendor'; vendorId: string; vendorName: string }
  | { kind: 'deleteItem'; vendorId: string; itemId: string; itemName: string }
  | { kind: 'resetDefaults' }
  | null;

const THEME_COLOR_KEYS: ThemeColor[] = ['emerald', 'rose', 'amber', 'blue', 'purple'];

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function AdminModal({
  open,
  database,
  initialVendorId,
  onClose,
  onUpdateDatabase,
  onResetDefaults,
  onNotify,
}: AdminModalProps) {
  const [selectedVendorId, setSelectedVendorId] = useState<string>(
    initialVendorId ?? database.vendors[0]?.id ?? '',
  );
  const [vendorDraft, setVendorDraft] = useState<VendorDraft | null>(null);
  const [itemDraft, setItemDraft] = useState<ItemDraft | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const activeEditVendor =
    database.vendors.find((v) => v.id === selectedVendorId) ?? database.vendors[0];

  const handleSelectVendor = (vendorId: string) => {
    setSelectedVendorId(vendorId);
    setVendorDraft(null);
    setItemDraft(null);
    setFormError(null);
  };

  const handleStartNewVendor = () => {
    setFormError(null);
    setItemDraft(null);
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
    setItemDraft(null);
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
      const nextVendors = database.vendors.map((v) =>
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
      onUpdateDatabase({ ...database, vendors: nextVendors });
      onNotify(`已儲存廠商「${trimmedName}」`, 'success');
    } else {
      const newVendor: Vendor = {
        id: generateId('vendor'),
        name: trimmedName,
        icon: vendorDraft.icon || '🏪',
        themeColor: vendorDraft.themeColor,
        headerTemplate: vendorDraft.headerTemplate.trim(),
        footerTemplate: vendorDraft.footerTemplate.trim(),
        items: [],
      };
      const nextVendors = [...database.vendors, newVendor];
      onUpdateDatabase({ ...database, vendors: nextVendors });
      setSelectedVendorId(newVendor.id);
      onNotify(`已新增廠商「${trimmedName}」`, 'success');
    }

    setVendorDraft(null);
    setFormError(null);
  };

  const handleMoveVendor = (vendorId: string, direction: -1 | 1) => {
    const index = database.vendors.findIndex((v) => v.id === vendorId);
    const targetIndex = index + direction;
    if (index === -1 || targetIndex < 0 || targetIndex >= database.vendors.length) return;

    const nextVendors = [...database.vendors];
    const [moved] = nextVendors.splice(index, 1);
    nextVendors.splice(targetIndex, 0, moved);
    onUpdateDatabase({ ...database, vendors: nextVendors });
  };

  const handleStartNewItem = () => {
    setFormError(null);
    setVendorDraft(null);
    setItemDraft({
      name: '',
      defaultUnit: '斤',
      stepInput: '1',
      quickTagsInput: '',
    });
  };

  const handleStartEditItem = (item: MenuItem) => {
    setFormError(null);
    setVendorDraft(null);
    setItemDraft({
      id: item.id,
      name: item.name,
      defaultUnit: item.defaultUnit,
      stepInput: String(item.step > 0 ? item.step : 1),
      quickTagsInput: (item.quickTags ?? []).join('、'),
    });
  };

  const handleSaveItem = () => {
    if (!itemDraft || !activeEditVendor) return;
    const trimmedName = itemDraft.name.trim();
    const trimmedUnit = itemDraft.defaultUnit.trim();
    const parsedStep = Number(itemDraft.stepInput);

    if (!trimmedName) {
      setFormError('請輸入品項名稱（例如：海茸）');
      return;
    }
    if (!trimmedUnit) {
      setFormError('請輸入品項單位（例如：斤、盒、把）');
      return;
    }
    if (!Number.isFinite(parsedStep) || parsedStep <= 0) {
      setFormError('跳動單位必須是大於 0 的數字（例如：0.5 或 1）');
      return;
    }

    const quickTags = itemDraft.quickTagsInput
      .split(/[,，、\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const nextItem: MenuItem = {
      id: itemDraft.id ?? generateId('item'),
      name: trimmedName,
      defaultUnit: trimmedUnit,
      step: Math.round(parsedStep * 100) / 100,
      ...(quickTags.length > 0 ? { quickTags } : {}),
    };

    const nextVendors = database.vendors.map((v) => {
      if (v.id !== activeEditVendor.id) return v;
      const exists = v.items.some((i) => i.id === nextItem.id);
      return {
        ...v,
        items: exists
          ? v.items.map((i) => (i.id === nextItem.id ? nextItem : i))
          : [...v.items, nextItem],
      };
    });

    onUpdateDatabase({ ...database, vendors: nextVendors });
    onNotify(
      itemDraft.id ? `已更新品項「${trimmedName}」` : `已新增品項「${trimmedName}」`,
      'success',
    );
    setItemDraft(null);
    setFormError(null);
  };

  const handleExportJson = () => {
    const jsonString = exportDatabaseToJson(database);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `elder-line-order-menu-${dateStamp}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    onNotify('✅ 已下載菜單設定檔 (.json)', 'success');
  };

  const handleImportFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setImportError(null);
    try {
      const text = await file.text();
      const result = parseAndValidateDatabaseJson(text);
      if (!result.ok) {
        setImportError(result.error);
        onNotify(`匯入失敗：${result.error}`, 'error');
        return;
      }

      onUpdateDatabase(result.data);
      setSelectedVendorId(result.data.vendors[0]?.id ?? '');
      setVendorDraft(null);
      setItemDraft(null);
      onNotify('✅ 已成功匯入設定檔並更新菜單', 'success');
    } catch {
      const msg = '無法讀取所選檔案，請確認是否為有效的 .json 設定檔';
      setImportError(msg);
      onNotify(msg, 'error');
    }
  };

  const handleConfirmAction = () => {
    if (!confirmState) return;

    if (confirmState.kind === 'deleteVendor') {
      if (database.vendors.length <= 1) {
        setFormError('至少需保留一家廠商，無法刪除最後一家廠商');
        setConfirmState(null);
        return;
      }
      const nextVendors = database.vendors.filter((v) => v.id !== confirmState.vendorId);
      onUpdateDatabase({ ...database, vendors: nextVendors });
      setSelectedVendorId(nextVendors[0]?.id ?? '');
      setVendorDraft(null);
      setItemDraft(null);
      onNotify(`已刪除廠商「${confirmState.vendorName}」`, 'success');
    } else if (confirmState.kind === 'deleteItem') {
      const nextVendors = database.vendors.map((v) =>
        v.id === confirmState.vendorId
          ? { ...v, items: v.items.filter((i) => i.id !== confirmState.itemId) }
          : v,
      );
      onUpdateDatabase({ ...database, vendors: nextVendors });
      onNotify(`已刪除品項「${confirmState.itemName}」`, 'success');
    } else if (confirmState.kind === 'resetDefaults') {
      onResetDefaults();
      setVendorDraft(null);
      setItemDraft(null);
      setImportError(null);
    }

    setConfirmState(null);
  };

  const parsedPreviewStep = Number(itemDraft?.stepInput ?? 1);
  const validPreviewStep =
    Number.isFinite(parsedPreviewStep) && parsedPreviewStep > 0 ? parsedPreviewStep : 1;

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col bg-slate-100"
      role="dialog"
      aria-modal="true"
      aria-label="家屬專用維護菜單後台"
    >
      {/* 頂部標題列 */}
      <header className="border-b-2 border-slate-300 bg-slate-900 px-4 py-3 text-white">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold">⚙️ 維護菜單與資料</h2>
            <p className="text-base font-medium text-slate-200">
              設定廠商、各品項單位與跳動單位
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[52px] items-center gap-1.5 rounded-2xl bg-white px-4 text-xl font-extrabold text-slate-900 hover:bg-slate-200"
          >
            <X className="h-6 w-6" aria-hidden="true" />
            <span>完成返回</span>
          </button>
        </div>
      </header>

      {/* 內容捲動區 */}
      <div className="flex-1 overflow-y-auto px-4 py-5">
        <div className="mx-auto max-w-lg space-y-6 pb-10">
          {/* 區塊 1：廠商管理 */}
          <section className="rounded-3xl border-2 border-slate-300 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xl font-extrabold text-slate-950">1. 選擇或管理廠商</h3>
              <button
                type="button"
                onClick={handleStartNewVendor}
                className="flex min-h-[52px] items-center gap-1.5 rounded-2xl bg-emerald-700 px-4 text-lg font-bold text-white hover:bg-emerald-800"
              >
                <Plus className="h-5 w-5" aria-hidden="true" />
                <span>新增廠商</span>
              </button>
            </div>

            <div className="mt-3 space-y-2.5">
              {database.vendors.map((vendor, index) => {
                const isSelected = activeEditVendor?.id === vendor.id;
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
                      onClick={() => handleSelectVendor(vendor.id)}
                      className="flex min-h-[52px] flex-1 items-center gap-2 text-left"
                    >
                      <span className="text-2xl">{vendor.icon || '🏪'}</span>
                      <div>
                        <div className="text-xl font-extrabold text-slate-950">{vendor.name}</div>
                        <div className="text-base font-semibold text-slate-700">
                          {vendor.items.length} 個品項
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMoveVendor(vendor.id, -1)}
                        aria-label={`將 ${vendor.name} 往上移`}
                        className="flex h-[52px] w-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 disabled:opacity-40"
                      >
                        <ArrowUp className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        disabled={index === database.vendors.length - 1}
                        onClick={() => handleMoveVendor(vendor.id, 1)}
                        aria-label={`將 ${vendor.name} 往下移`}
                        className="flex h-[52px] w-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 disabled:opacity-40"
                      >
                        <ArrowDown className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartEditVendor(vendor)}
                        aria-label={`編輯 ${vendor.name}`}
                        className="flex h-[52px] w-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white text-blue-800 hover:bg-blue-50"
                      >
                        <Pencil className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        disabled={database.vendors.length <= 1}
                        onClick={() =>
                          setConfirmState({
                            kind: 'deleteVendor',
                            vendorId: vendor.id,
                            vendorName: vendor.name,
                          })
                        }
                        aria-label={`刪除 ${vendor.name}`}
                        className="flex h-[52px] w-[48px] items-center justify-center rounded-xl border border-rose-300 bg-rose-50 text-rose-700 disabled:opacity-40"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 廠商編輯表單 */}
            {vendorDraft && (
              <div className="mt-4 rounded-2xl border-2 border-emerald-600 bg-emerald-50/70 p-4 space-y-4">
                <h4 className="text-xl font-extrabold text-slate-950">
                  {vendorDraft.id ? '編輯廠商資料' : '新增廠商'}
                </h4>

                <div>
                  <label className="block text-lg font-bold text-slate-900">廠商名稱</label>
                  <input
                    type="text"
                    value={vendorDraft.name}
                    onChange={(e) => setVendorDraft({ ...vendorDraft, name: e.target.value })}
                    placeholder="例如：山珍香菇行"
                    className="mt-1.5 min-h-[52px] w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-xl font-bold text-slate-950"
                  />
                </div>

                <div>
                  <label className="block text-lg font-bold text-slate-900">圖示</label>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {VENDOR_EMOJI_OPTIONS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setVendorDraft({ ...vendorDraft, icon: emoji })}
                        className={`flex h-[52px] w-[52px] items-center justify-center rounded-xl border-2 text-2xl ${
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
                  <label className="block text-lg font-bold text-slate-900">識別色</label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {THEME_COLOR_KEYS.map((colorKey) => {
                      const t = VENDOR_THEMES[colorKey];
                      const active = vendorDraft.themeColor === colorKey;
                      return (
                        <button
                          key={colorKey}
                          type="button"
                          onClick={() => setVendorDraft({ ...vendorDraft, themeColor: colorKey })}
                          className={`flex min-h-[52px] items-center gap-2 rounded-xl border-2 px-3 text-lg font-bold ${
                            active
                              ? 'border-slate-900 bg-white text-slate-950 shadow-sm'
                              : 'border-slate-300 bg-slate-100 text-slate-800'
                          }`}
                        >
                          <span className={`h-4 w-4 rounded-full ${t.dotColor}`} />
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <details className="rounded-xl border border-slate-300 bg-white p-3">
                  <summary className="cursor-pointer text-lg font-bold text-slate-800">
                    選填：自訂開頭 / 結尾文字（預設空白，直接輸出訂貨項目）
                  </summary>
                  <div className="mt-3 space-y-3">
                    <div>
                      <label className="block text-base font-bold text-slate-800">開頭文字（選填）</label>
                      <input
                        type="text"
                        value={vendorDraft.headerTemplate}
                        onChange={(e) =>
                          setVendorDraft({ ...vendorDraft, headerTemplate: e.target.value })
                        }
                        placeholder="留白則直接列出訂貨項目"
                        className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-lg text-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block text-base font-bold text-slate-800">結尾文字（選填）</label>
                      <input
                        type="text"
                        value={vendorDraft.footerTemplate}
                        onChange={(e) =>
                          setVendorDraft({ ...vendorDraft, footerTemplate: e.target.value })
                        }
                        placeholder="留白則直接列出訂貨項目"
                        className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-lg text-slate-950"
                      />
                    </div>
                  </div>
                </details>

                {formError && (
                  <p className="rounded-xl bg-rose-100 px-3 py-2 text-lg font-bold text-rose-800">
                    {formError}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setVendorDraft(null);
                      setFormError(null);
                    }}
                    className="min-h-[52px] rounded-xl border-2 border-slate-300 bg-white text-lg font-bold text-slate-800"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveVendor}
                    className="flex min-h-[52px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 text-lg font-bold text-white hover:bg-emerald-800"
                  >
                    <Save className="h-5 w-5" />
                    <span>儲存廠商</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* 區塊 2：品項與單位 / 跳動單位管理 */}
          {activeEditVendor && (
            <section className="rounded-3xl border-2 border-slate-300 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xl font-extrabold text-slate-950">
                  2. {activeEditVendor.icon} {activeEditVendor.name} — 品項設定
                </h3>
                <button
                  type="button"
                  onClick={handleStartNewItem}
                  className="flex min-h-[52px] items-center gap-1.5 rounded-2xl bg-blue-700 px-4 text-lg font-bold text-white hover:bg-blue-800"
                >
                  <Plus className="h-5 w-5" aria-hidden="true" />
                  <span>新增品項</span>
                </button>
              </div>

              {/* 新增/編輯品項表單 */}
              {itemDraft && (
                <div className="mt-4 rounded-2xl border-2 border-blue-600 bg-blue-50/70 p-4 space-y-4">
                  <h4 className="text-xl font-extrabold text-slate-950">
                    {itemDraft.id ? '編輯品項' : '新增品項'}
                  </h4>

                  <div>
                    <label className="block text-lg font-bold text-slate-900">品項名稱</label>
                    <input
                      type="text"
                      value={itemDraft.name}
                      onChange={(e) => setItemDraft({ ...itemDraft, name: e.target.value })}
                      placeholder="例如：海茸、木耳、香菇"
                      className="mt-1.5 min-h-[52px] w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-xl font-bold text-slate-950"
                    />
                  </div>

                  {/* 單位設定 */}
                  <div>
                    <label className="block text-lg font-bold text-slate-900">單位</label>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {COMMON_UNITS.map((unit) => (
                        <button
                          key={unit}
                          type="button"
                          onClick={() => setItemDraft({ ...itemDraft, defaultUnit: unit })}
                          className={`min-h-[48px] min-w-[54px] rounded-xl border-2 px-3 text-lg font-bold ${
                            itemDraft.defaultUnit === unit
                              ? 'border-blue-700 bg-blue-700 text-white'
                              : 'border-slate-300 bg-white text-slate-900'
                          }`}
                        >
                          {unit}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={itemDraft.defaultUnit}
                      onChange={(e) => setItemDraft({ ...itemDraft, defaultUnit: e.target.value })}
                      placeholder="或自行輸入其他單位"
                      className="mt-2 min-h-[52px] w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-xl font-bold text-slate-950"
                    />
                  </div>

                  {/* 跳動單位設定 */}
                  <div>
                    <label className="block text-lg font-bold text-slate-900">
                      跳動單位（每按一次加減多少）
                    </label>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {COMMON_STEPS.map((stepVal) => (
                        <button
                          key={stepVal}
                          type="button"
                          onClick={() =>
                            setItemDraft({ ...itemDraft, stepInput: String(stepVal) })
                          }
                          className={`min-h-[48px] rounded-xl border-2 px-3.5 text-lg font-bold ${
                            Number(itemDraft.stepInput) === stepVal
                              ? 'border-blue-700 bg-blue-700 text-white'
                              : 'border-slate-300 bg-white text-slate-900'
                          }`}
                        >
                          {stepVal === 0.5 ? '0.5（半）' : stepVal}
                        </button>
                      ))}
                    </div>
                    <input
                      type="number"
                      step="0.5"
                      min="0.1"
                      value={itemDraft.stepInput}
                      onChange={(e) => setItemDraft({ ...itemDraft, stepInput: e.target.value })}
                      placeholder="例如：0.5 或 1"
                      className="mt-2 min-h-[52px] w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-xl font-bold text-slate-950"
                    />
                    <p className="mt-1.5 rounded-xl bg-white px-3 py-2 text-lg font-bold text-blue-900 border border-blue-200">
                      輸出預覽：點一下顯示「
                      {itemDraft.name.trim() || '品項'}
                      {formatQuantityWithUnit(validPreviewStep, itemDraft.defaultUnit || '單位')}」
                    </p>
                  </div>

                  {/* 快捷備註 */}
                  <div>
                    <label className="block text-lg font-bold text-slate-900">
                      快捷備註（選填，用頓號或逗號分隔）
                    </label>
                    <input
                      type="text"
                      value={itemDraft.quickTagsInput}
                      onChange={(e) =>
                        setItemDraft({ ...itemDraft, quickTagsInput: e.target.value })
                      }
                      placeholder="例如：要嫩一點、切好"
                      className="mt-1.5 min-h-[52px] w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-lg font-bold text-slate-950"
                    />
                  </div>

                  {formError && (
                    <p className="rounded-xl bg-rose-100 px-3 py-2 text-lg font-bold text-rose-800">
                      {formError}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setItemDraft(null);
                        setFormError(null);
                      }}
                      className="min-h-[52px] rounded-xl border-2 border-slate-300 bg-white text-lg font-bold text-slate-800"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveItem}
                      className="flex min-h-[52px] items-center justify-center gap-1.5 rounded-xl bg-blue-700 text-lg font-bold text-white hover:bg-blue-800"
                    >
                      <Save className="h-5 w-5" />
                      <span>儲存品項</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 品項列表 */}
              <div className="mt-3 space-y-2.5">
                {activeEditVendor.items.length === 0 ? (
                  <p className="rounded-2xl bg-slate-50 p-4 text-center text-lg font-semibold text-slate-700">
                    尚未建立品項，請點擊右上角「新增品項」
                  </p>
                ) : (
                  activeEditVendor.items.map((item) => {
                    const stepText = formatStepText(item.step > 0 ? item.step : 1, item.defaultUnit);
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-2xl border-2 border-slate-200 bg-slate-50 p-3"
                      >
                        <div>
                          <div className="text-xl font-extrabold text-slate-950">{item.name}</div>
                          <div className="text-base font-bold text-slate-700">
                            單位：{item.defaultUnit} ｜ 跳動：+{stepText}
                            {item.quickTags && item.quickTags.length > 0
                              ? ` ｜ 備註：${item.quickTags.join('、')}`
                              : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleStartEditItem(item)}
                            aria-label={`編輯 ${item.name}`}
                            className="flex h-[52px] w-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white text-blue-800"
                          >
                            <Pencil className="h-5 w-5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                kind: 'deleteItem',
                                vendorId: activeEditVendor.id,
                                itemId: item.id,
                                itemName: item.name,
                              })
                            }
                            aria-label={`刪除 ${item.name}`}
                            className="flex h-[52px] w-[48px] items-center justify-center rounded-xl border border-rose-300 bg-rose-50 text-rose-700"
                          >
                            <Trash2 className="h-5 w-5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}

          {/* 區塊 3：資料備份、匯入與還原 */}
          <section className="rounded-3xl border-2 border-slate-300 bg-white p-4 shadow-xs space-y-3">
            <h3 className="text-xl font-extrabold text-slate-950">3. 設定檔備份與還原</h3>
            <p className="text-base font-medium text-slate-700">
              可將所有廠商與菜單匯出成 .json 檔案傳給家人手機匯入，快速完成同步。
            </p>

            {importError && (
              <div
                role="alert"
                className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-3.5 text-lg font-bold text-rose-800"
              >
                匯入錯誤：{importError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 text-lg font-bold text-white hover:bg-slate-800"
              >
                <Download className="h-5 w-5" aria-hidden="true" />
                <span>匯出設定檔 (.json)</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border-2 border-slate-400 bg-slate-100 px-4 text-lg font-bold text-slate-900 hover:bg-slate-200"
              >
                <Upload className="h-5 w-5" aria-hidden="true" />
                <span>匯入設定檔 (.json)</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFileChange}
                className="hidden"
              />
            </div>

            <button
              type="button"
              onClick={() => setConfirmState({ kind: 'resetDefaults' })}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-rose-300 bg-rose-50 px-4 text-lg font-bold text-rose-800 hover:bg-rose-100"
            >
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
              <span>還原預設廠商與菜單</span>
            </button>
          </section>
        </div>
      </div>

      <ConfirmModal
        open={confirmState !== null}
        danger
        title={
          confirmState?.kind === 'deleteVendor'
            ? '確定要刪除廠商？'
            : confirmState?.kind === 'deleteItem'
              ? '確定要刪除品項？'
              : '確定要還原預設菜單？'
        }
        message={
          confirmState?.kind === 'deleteVendor'
            ? `確定要刪除「${confirmState.vendorName}」與底下的所有品項嗎？`
            : confirmState?.kind === 'deleteItem'
              ? `確定要刪除「${confirmState.itemName}」嗎？`
              : '這將會覆蓋目前所有自訂廠商與品項，並清空購物車。建議先匯出備份再執行。'
        }
        confirmText="確定執行"
        cancelText="取消"
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
