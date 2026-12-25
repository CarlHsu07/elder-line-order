import { X } from 'lucide-react';
import { useRef, useState } from 'react';
import { ConfirmModal } from '../../../shared/components/ConfirmModal';
import { useModalA11y } from '../../../shared/hooks/useModalA11y';
import type { AppDatabase, MenuItem, UiScale, Vendor } from '../../../shared/types/order';
import { BackupSection } from './BackupSection';
import { ItemManager } from './ItemManager';
import { PreferencesSection } from './PreferencesSection';
import { VendorManager } from './VendorManager';

interface AdminModalProps {
  open: boolean;
  database: AppDatabase;
  initialVendorId?: string;
  uiScale: UiScale;
  adminPin: string | null;
  onChangeUiScale: (scale: UiScale) => void;
  onUpdateAdminPin: (pin: string | null) => boolean;
  onClose: () => void;
  onUpdateDatabase: (nextDb: AppDatabase) => void;
  onResetDefaults: () => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

type ConfirmState =
  | { kind: 'deleteVendor'; vendorId: string; vendorName: string }
  | { kind: 'deleteItem'; vendorId: string; itemId: string; itemName: string }
  | { kind: 'importDb'; nextDb: AppDatabase }
  | { kind: 'resetDefaults' }
  | null;

export function AdminModal({
  open,
  database,
  initialVendorId,
  uiScale,
  adminPin,
  onChangeUiScale,
  onUpdateAdminPin,
  onClose,
  onUpdateDatabase,
  onResetDefaults,
  onNotify,
}: AdminModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useModalA11y(open, onClose, dialogRef);

  const [selectedVendorId, setSelectedVendorId] = useState<string>(
    initialVendorId ?? database.vendors[0]?.id ?? '',
  );
  const [vendorResetKey, setVendorResetKey] = useState(0);
  const [itemResetKey, setItemResetKey] = useState(0);
  const [confirmState, setConfirmState] = useState<ConfirmState>(null);

  if (!open) return null;

  const activeEditVendor =
    database.vendors.find((v) => v.id === selectedVendorId) ?? database.vendors[0];

  const handleSaveVendors = (
    nextVendors: Vendor[],
    notifyText?: string,
    selectNextVendorId?: string,
  ) => {
    onUpdateDatabase({ ...database, vendors: nextVendors });
    if (selectNextVendorId) {
      setSelectedVendorId(selectNextVendorId);
    }
    if (notifyText) {
      onNotify(notifyText, 'success');
    }
  };

  const handleUpdateVendorItems = (
    vendorId: string,
    nextItems: MenuItem[],
    notifyText?: string,
  ) => {
    const nextVendors = database.vendors.map((v) =>
      v.id === vendorId ? { ...v, items: nextItems } : v,
    );
    onUpdateDatabase({ ...database, vendors: nextVendors });
    if (notifyText) {
      onNotify(notifyText, 'success');
    }
  };

  const handleConfirmAction = () => {
    if (!confirmState) return;

    if (confirmState.kind === 'deleteVendor') {
      if (database.vendors.length <= 1) {
        onNotify('至少需保留一家廠商，無法刪除最後一家廠商', 'error');
        setConfirmState(null);
        return;
      }
      const nextVendors = database.vendors.filter((v) => v.id !== confirmState.vendorId);
      onUpdateDatabase({ ...database, vendors: nextVendors });
      setSelectedVendorId(nextVendors[0]?.id ?? '');
      setVendorResetKey((k) => k + 1);
      setItemResetKey((k) => k + 1);
      onNotify(`已刪除廠商「${confirmState.vendorName}」`, 'success');
    } else if (confirmState.kind === 'deleteItem') {
      const nextVendors = database.vendors.map((v) =>
        v.id === confirmState.vendorId
          ? { ...v, items: v.items.filter((i) => i.id !== confirmState.itemId) }
          : v,
      );
      onUpdateDatabase({ ...database, vendors: nextVendors });
      setItemResetKey((k) => k + 1);
      onNotify(`已刪除品項「${confirmState.itemName}」`, 'success');
    } else if (confirmState.kind === 'importDb') {
      onUpdateDatabase(confirmState.nextDb);
      setSelectedVendorId(confirmState.nextDb.vendors[0]?.id ?? '');
      setVendorResetKey((k) => k + 1);
      setItemResetKey((k) => k + 1);
      onNotify('✅ 已成功匯入設定檔並更新菜單', 'success');
    } else if (confirmState.kind === 'resetDefaults') {
      onResetDefaults();
      setSelectedVendorId('');
      setVendorResetKey((k) => k + 1);
      setItemResetKey((k) => k + 1);
    }

    setConfirmState(null);
  };

  const confirmCopy = (() => {
    if (!confirmState) {
      return { title: '', message: '', confirmText: '確定執行' };
    }
    if (confirmState.kind === 'deleteVendor') {
      return {
        title: '確定要刪除廠商？',
        message: `確定要刪除「${confirmState.vendorName}」與底下的所有品項嗎？`,
        confirmText: '確定執行',
      };
    }
    if (confirmState.kind === 'deleteItem') {
      return {
        title: '確定要刪除品項？',
        message: `確定要刪除「${confirmState.itemName}」嗎？`,
        confirmText: '確定執行',
      };
    }
    if (confirmState.kind === 'importDb') {
      const vendorCount = confirmState.nextDb.vendors.length;
      const itemCount = confirmState.nextDb.vendors.reduce(
        (sum, vendor) => sum + vendor.items.length,
        0,
      );
      return {
        title: '確定要匯入設定檔？',
        message: `即將匯入 ${vendorCount} 家廠商、共 ${itemCount} 個品項。這會覆蓋目前的廠商與菜單（已移除品項會自動從購物車清除），確定要匯入嗎？`,
        confirmText: '確定匯入',
      };
    }
    return {
      title: '確定要還原預設菜單？',
      message: '這將會覆蓋目前所有自訂廠商與品項，並清空購物車。建議先匯出備份再執行。',
      confirmText: '確定執行',
    };
  })();

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="anim-sheet-up fixed inset-0 z-40 flex flex-col bg-slate-100 outline-none"
      role="dialog"
      aria-modal="true"
      aria-label="家屬專用維護菜單後台"
    >
      {/* 頂部標題列 */}
      <header className="border-b-2 border-slate-300 bg-slate-900 px-3.5 py-3 text-white">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-xl font-extrabold">⚙️ 維護菜單與設定</h2>
            <p className="truncate text-sm font-medium text-slate-200">
              廠商、品項排序、單位與防誤觸設定
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-2xl bg-white px-3.5 text-lg font-extrabold text-slate-900 hover:bg-slate-200 whitespace-nowrap"
          >
            <X className="h-5 w-5" aria-hidden="true" />
            <span>完成返回</span>
          </button>
        </div>
      </header>

      {/* 內容捲動區 */}
      <div className="flex-1 overflow-y-auto px-3.5 py-4">
        <div className="mx-auto max-w-lg space-y-5 pb-10">
          <VendorManager
            key={vendorResetKey}
            vendors={database.vendors}
            selectedVendorId={activeEditVendor?.id ?? ''}
            onSelectVendor={setSelectedVendorId}
            onSaveVendors={handleSaveVendors}
            onRequestDeleteVendor={(vendor) =>
              setConfirmState({
                kind: 'deleteVendor',
                vendorId: vendor.id,
                vendorName: vendor.name,
              })
            }
          />

          {activeEditVendor && (
            <ItemManager
              key={`${activeEditVendor.id}-${itemResetKey}`}
              vendor={activeEditVendor}
              onUpdateVendorItems={handleUpdateVendorItems}
              onRequestDeleteItem={(vendor, item) =>
                setConfirmState({
                  kind: 'deleteItem',
                  vendorId: vendor.id,
                  itemId: item.id,
                  itemName: item.name,
                })
              }
            />
          )}

          <PreferencesSection
            uiScale={uiScale}
            adminPin={adminPin}
            onChangeUiScale={onChangeUiScale}
            onUpdateAdminPin={onUpdateAdminPin}
            onNotify={onNotify}
          />

          <BackupSection
            database={database}
            onRequestImport={(nextDb) => setConfirmState({ kind: 'importDb', nextDb })}
            onRequestReset={() => setConfirmState({ kind: 'resetDefaults' })}
            onNotify={onNotify}
          />
        </div>
      </div>

      <ConfirmModal
        open={confirmState !== null}
        danger
        title={confirmCopy.title}
        message={confirmCopy.message}
        confirmText={confirmCopy.confirmText}
        cancelText="取消"
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}

export default AdminModal;
