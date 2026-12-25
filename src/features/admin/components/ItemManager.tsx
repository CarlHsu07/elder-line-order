import { ArrowDown, ArrowUp, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { COMMON_STEPS, COMMON_UNITS } from '../../../shared/data/defaultVendors';
import type { MenuItem, Vendor } from '../../../shared/types/order';
import { moveArrayItem } from '../../../shared/utils/array';
import { createId } from '../../../shared/utils/id';
import { formatQuantityWithUnit, formatStepText } from '../../ordering/utils/messageFormatter';

interface ItemDraft {
  id?: string;
  name: string;
  defaultUnit: string;
  stepInput: string;
  quickTagsInput: string;
}

interface ItemManagerProps {
  vendor: Vendor;
  onUpdateVendorItems: (vendorId: string, nextItems: MenuItem[], notifyText?: string) => void;
  onRequestDeleteItem: (vendor: Vendor, item: MenuItem) => void;
}

export function ItemManager({
  vendor,
  onUpdateVendorItems,
  onRequestDeleteItem,
}: ItemManagerProps) {
  const [itemDraft, setItemDraft] = useState<ItemDraft | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const handleStartNewItem = () => {
    setFormError(null);
    setItemDraft({
      name: '',
      defaultUnit: '斤',
      stepInput: '1',
      quickTagsInput: '',
    });
  };

  const handleStartEditItem = (item: MenuItem) => {
    setFormError(null);
    setItemDraft({
      id: item.id,
      name: item.name,
      defaultUnit: item.defaultUnit,
      stepInput: String(item.step > 0 ? item.step : 1),
      quickTagsInput: (item.quickTags ?? []).join('、'),
    });
  };

  const handleMoveItem = (itemId: string, direction: -1 | 1) => {
    const index = vendor.items.findIndex((i) => i.id === itemId);
    const nextItems = moveArrayItem(vendor.items, index, direction);
    if (nextItems !== vendor.items) {
      onUpdateVendorItems(vendor.id, nextItems);
    }
  };

  const handleSaveItem = () => {
    if (!itemDraft) return;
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
      id: itemDraft.id ?? createId('item'),
      name: trimmedName,
      defaultUnit: trimmedUnit,
      step: Math.round(parsedStep * 100) / 100,
      ...(quickTags.length > 0 ? { quickTags } : {}),
    };

    const exists = vendor.items.some((i) => i.id === nextItem.id);
    const nextItems = exists
      ? vendor.items.map((i) => (i.id === nextItem.id ? nextItem : i))
      : [...vendor.items, nextItem];

    onUpdateVendorItems(
      vendor.id,
      nextItems,
      itemDraft.id ? `已更新品項「${trimmedName}」` : `已新增品項「${trimmedName}」`,
    );
    setItemDraft(null);
    setFormError(null);
  };

  const parsedPreviewStep = Number(itemDraft?.stepInput ?? 1);
  const validPreviewStep =
    Number.isFinite(parsedPreviewStep) && parsedPreviewStep > 0 ? parsedPreviewStep : 1;

  return (
    <section className="rounded-3xl border-2 border-slate-300 bg-white p-3.5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="min-w-0 flex-1 break-words text-lg font-extrabold text-slate-950">
          2. {vendor.icon} {vendor.name} — 品項與排序
        </h3>
        <button
          type="button"
          onClick={handleStartNewItem}
          className="flex min-h-[46px] shrink-0 items-center gap-1 rounded-2xl bg-blue-700 px-3.5 text-base font-bold text-white hover:bg-blue-800 whitespace-nowrap"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          <span>新增品項</span>
        </button>
      </div>

      {itemDraft && (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            handleSaveItem();
          }}
          className="mt-4 space-y-4 rounded-2xl border-2 border-blue-600 bg-blue-50/70 p-3.5"
        >
          <h4 className="text-lg font-extrabold text-slate-950">
            {itemDraft.id ? '編輯品項' : '新增品項'}
          </h4>

          <div>
            <label htmlFor="item-name-input" className="block text-base font-bold text-slate-900">
              品項名稱
            </label>
            <input
              id="item-name-input"
              type="text"
              value={itemDraft.name}
              onChange={(e) => setItemDraft({ ...itemDraft, name: e.target.value })}
              placeholder="例如：海茸、木耳、香菇"
              className="mt-1.5 min-h-[48px] w-full rounded-xl border-2 border-slate-300 bg-white px-3 text-lg font-bold text-slate-950"
            />
          </div>

          <div>
            <label htmlFor="item-unit-input" className="block text-base font-bold text-slate-900">
              單位
            </label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {COMMON_UNITS.map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => setItemDraft({ ...itemDraft, defaultUnit: unit })}
                  className={`min-h-[44px] min-w-[48px] rounded-xl border-2 px-3 text-base font-bold ${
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
              id="item-unit-input"
              type="text"
              value={itemDraft.defaultUnit}
              onChange={(e) => setItemDraft({ ...itemDraft, defaultUnit: e.target.value })}
              placeholder="或自行輸入其他單位"
              className="mt-2 min-h-[48px] w-full rounded-xl border-2 border-slate-300 bg-white px-3 text-lg font-bold text-slate-950"
            />
          </div>

          <div>
            <label htmlFor="item-step-input" className="block text-base font-bold text-slate-900">
              跳動單位（每按一次加減多少）
            </label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {COMMON_STEPS.map((stepVal) => (
                <button
                  key={stepVal}
                  type="button"
                  onClick={() => setItemDraft({ ...itemDraft, stepInput: String(stepVal) })}
                  className={`min-h-[44px] rounded-xl border-2 px-3 text-base font-bold ${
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
              id="item-step-input"
              type="number"
              step="any"
              min="0.1"
              value={itemDraft.stepInput}
              onChange={(e) => setItemDraft({ ...itemDraft, stepInput: e.target.value })}
              placeholder="例如：0.5 或 1"
              className="mt-2 min-h-[48px] w-full rounded-xl border-2 border-slate-300 bg-white px-3 text-lg font-bold text-slate-950"
            />
            <p className="mt-1.5 rounded-xl border border-blue-200 bg-white px-3 py-2 text-base font-bold text-blue-900">
              輸出預覽：點一下顯示「
              {itemDraft.name.trim() || '品項'}
              {formatQuantityWithUnit(validPreviewStep, itemDraft.defaultUnit || '單位')}」
            </p>
          </div>

          <div>
            <label htmlFor="item-tags-input" className="block text-base font-bold text-slate-900">
              快捷備註（選填，用頓號或逗號分隔）
            </label>
            <input
              id="item-tags-input"
              type="text"
              value={itemDraft.quickTagsInput}
              onChange={(e) => setItemDraft({ ...itemDraft, quickTagsInput: e.target.value })}
              placeholder="例如：要嫩一點、切好"
              className="mt-1.5 min-h-[48px] w-full rounded-xl border-2 border-slate-300 bg-white px-3 text-base font-bold text-slate-950"
            />
          </div>

          {formError && (
            <p className="rounded-xl bg-rose-100 px-3 py-2 text-base font-bold text-rose-800">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setItemDraft(null);
                setFormError(null);
              }}
              className="min-h-[48px] rounded-xl border-2 border-slate-300 bg-white text-base font-bold text-slate-800"
            >
              取消
            </button>
            <button
              type="submit"
              className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-blue-700 text-base font-bold text-white hover:bg-blue-800"
            >
              <Save className="h-5 w-5" />
              <span>儲存品項</span>
            </button>
          </div>
        </form>
      )}

      <div className="mt-3 space-y-2.5">
        {vendor.items.length === 0 ? (
          <p className="rounded-2xl bg-slate-50 p-4 text-center text-base font-semibold text-slate-700">
            尚未建立品項，請點擊右上角「新增品項」
          </p>
        ) : (
          vendor.items.map((item, idx) => {
            const stepText = formatStepText(item.step > 0 ? item.step : 1, item.defaultUnit);
            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 border-slate-200 bg-slate-50 p-3"
              >
                <div className="min-w-[140px] flex-1">
                  <div className="break-words text-lg font-extrabold text-slate-950">
                    {item.name}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1.5 text-sm font-bold text-slate-700">
                    <span className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 whitespace-nowrap">
                      單位：{item.defaultUnit}
                    </span>
                    <span className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 whitespace-nowrap">
                      跳動：+{stepText}
                    </span>
                    {item.quickTags && item.quickTags.length > 0 && (
                      <span className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 break-words">
                        備註：{item.quickTags.join('、')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveItem(item.id, -1)}
                    aria-label={`將 ${item.name} 往上移`}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 disabled:opacity-40"
                  >
                    <ArrowUp className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === vendor.items.length - 1}
                    onClick={() => handleMoveItem(item.id, 1)}
                    aria-label={`將 ${item.name} 往下移`}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 disabled:opacity-40"
                  >
                    <ArrowDown className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartEditItem(item)}
                    aria-label={`編輯 ${item.name}`}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-blue-800 hover:bg-blue-50"
                  >
                    <Pencil className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestDeleteItem(vendor, item)}
                    aria-label={`刪除 ${item.name}`}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-rose-300 bg-rose-50 text-rose-700"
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
  );
}
