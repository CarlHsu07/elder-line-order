import { Lock } from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { LinePreviewBar } from './features/ordering/components/LinePreviewBar';
import { MenuGrid } from './features/ordering/components/MenuGrid';
import { OrderCart } from './features/ordering/components/OrderCart';
import { VendorTabs } from './features/ordering/components/VendorTabs';
import { useOrderCarts } from './features/ordering/hooks/useOrderCarts';
import { ConfirmModal } from './shared/components/ConfirmModal';
import { ToastBanner } from './shared/components/ToastBanner';
import { VENDOR_THEMES } from './shared/data/defaultVendors';
import { useAppPreferences } from './shared/hooks/useAppPreferences';
import { useToast } from './shared/hooks/useToast';
import { useVendorDatabase } from './shared/hooks/useVendorDatabase';
import type { AppDatabase, UiScale } from './shared/types/order';

const AdminGuardModal = lazy(
  () => import('./features/admin/components/AdminGuardModal'),
);
const AdminModal = lazy(() => import('./features/admin/components/AdminModal'));

const SCALE_OPTIONS: { value: UiScale; label: string }[] = [
  { value: 'sm', label: '精巧' },
  { value: 'md', label: '標準' },
  { value: 'lg', label: '大字' },
];

function ModalLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="rounded-2xl border-2 border-slate-200 bg-white px-6 py-4 text-xl font-extrabold text-slate-900 shadow-xl">
        載入中，請稍候...
      </div>
    </div>
  );
}

export function App() {
  const { toast, showToast, dismissToast } = useToast();
  const { uiScale, setUiScale, adminPin, updateAdminPin } = useAppPreferences();
  const {
    database,
    vendors,
    activeVendor,
    activeVendorId,
    setActiveVendorId,
    updateDatabase,
    resetToDefaultDatabase,
  } = useVendorDatabase();

  const {
    carts,
    activeCart,
    activeLastOrder,
    addMenuItemToCart,
    adjustItemQuantity,
    removeItemFromCart,
    toggleItemTag,
    clearActiveCart,
    recordLastOrder,
    restoreLastOrder,
    reconcileWithDatabase,
    resetAllCarts,
  } = useOrderCarts({
    activeVendor,
    showToast,
    dismissToast,
  });

  const [sizePickerOpen, setSizePickerOpen] = useState(false);
  const [guardOpen, setGuardOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const handleUpdateDatabase = useCallback(
    (nextDb: AppDatabase) => {
      updateDatabase(nextDb);
    },
    [updateDatabase],
  );

  const handleResetDefaults = useCallback(() => {
    resetToDefaultDatabase();
    resetAllCarts();
    showToast('已還原為預設廠商與菜單', 'success');
  }, [resetAllCarts, resetToDefaultDatabase, showToast]);

  const theme = VENDOR_THEMES[activeVendor.themeColor] ?? VENDOR_THEMES.emerald;

  useEffect(() => {
    reconcileWithDatabase(database);
  }, [database, reconcileWithDatabase]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme.themeHex);
    }
  }, [theme.themeHex]);

  return (
    <div className="min-h-dvh bg-slate-200">
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col bg-slate-50 shadow-2xl">
        <ToastBanner toast={toast} />

        {/* 頂部廠商主題標題列（瘦身防跑版 + 精巧 Aa 字級切換） */}
        <header className={`${theme.headerBg} px-3.5 py-3 text-white transition-colors`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="shrink-0 text-2xl leading-none" aria-hidden="true">
                {activeVendor.icon || '🏪'}
              </span>
              <h1 className="min-w-0 truncate text-xl font-extrabold leading-tight">
                {activeVendor.name}
              </h1>
            </div>

            <button
              type="button"
              onClick={() => setSizePickerOpen((prev) => !prev)}
              aria-expanded={sizePickerOpen}
              aria-label="調整畫面文字大小"
              className="flex min-h-[42px] shrink-0 items-center gap-1 rounded-xl border border-white/40 bg-black/20 px-3 text-base font-extrabold text-white transition hover:bg-black/30 whitespace-nowrap"
            >
              <span>Aa</span>
              <span className="text-sm">
                {SCALE_OPTIONS.find((s) => s.value === uiScale)?.label}
              </span>
            </button>
          </div>

          {sizePickerOpen && (
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-2xl bg-black/20 p-2">
              <span className="pl-1 text-sm font-bold text-white/95 whitespace-nowrap">
                畫面大小：
              </span>
              <div className="grid flex-1 grid-cols-3 gap-1.5">
                {SCALE_OPTIONS.map((opt) => {
                  const active = uiScale === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setUiScale(opt.value);
                        setSizePickerOpen(false);
                      }}
                      aria-pressed={active}
                      className={`min-h-[38px] rounded-xl text-base font-extrabold transition ${
                        active
                          ? 'bg-white text-slate-950 shadow-xs'
                          : 'bg-white/15 text-white hover:bg-white/25'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </header>

        {/* 頂部多廠商大按鈕切換列 */}
        <VendorTabs
          vendors={vendors}
          activeVendorId={activeVendorId}
          carts={carts}
          onSelectVendor={setActiveVendorId}
        />

        {/* 主操作區：品項點選區 + 已選清單 + 頁底低調維護入口 */}
        <main className="flex-1">
          <MenuGrid
            vendor={activeVendor}
            cartItems={activeCart}
            onAddItem={addMenuItemToCart}
          />

          <OrderCart
            vendor={activeVendor}
            cartItems={activeCart}
            lastOrderItems={activeLastOrder}
            onAdjustQuantity={adjustItemQuantity}
            onRemoveItem={removeItemFromCart}
            onToggleTag={toggleItemTag}
            onRequestClear={() => setClearConfirmOpen(true)}
            onRestoreLastOrder={restoreLastOrder}
          />

          {/* 低調防誤觸維護入口（移離頂部視覺熱區） */}
          <div className="px-4 pt-2 pb-6 text-center">
            <button
              type="button"
              onClick={() => setGuardOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>家屬維護菜單（需長按或密碼）</span>
            </button>
          </div>
        </main>

        {/* 底部固定預覽與一鍵傳 LINE / 複製 */}
        <LinePreviewBar
          vendor={activeVendor}
          cartItems={activeCart}
          onOrderDispatched={recordLastOrder}
          onNotify={showToast}
        />

        {/* 清空購物車二次確認 */}
        <ConfirmModal
          open={clearConfirmOpen}
          danger
          title="確定清空此家清單？"
          message={`要清除「${activeVendor.name}」目前已點選的所有品項嗎？其他廠商的清單不會受影響。`}
          confirmText="確定清空"
          cancelText="先不要"
          onConfirm={() => {
            clearActiveCart();
            setClearConfirmOpen(false);
          }}
          onCancel={() => setClearConfirmOpen(false)}
        />

        {/* 延遲載入：維護入口防誤觸保護彈窗 */}
        {guardOpen && (
          <Suspense fallback={<ModalLoadingFallback />}>
            <AdminGuardModal
              open={guardOpen}
              adminPin={adminPin}
              onUnlock={() => {
                setGuardOpen(false);
                setAdminOpen(true);
              }}
              onResetPin={() => {
                updateAdminPin(null);
                showToast('已重設密碼，改回長按 2 秒進入', 'success');
              }}
              onCancel={() => setGuardOpen(false)}
            />
          </Suspense>
        )}

        {/* 延遲載入：家屬維護後台 */}
        {adminOpen && (
          <Suspense fallback={<ModalLoadingFallback />}>
            <AdminModal
              open={adminOpen}
              database={database}
              initialVendorId={activeVendorId}
              uiScale={uiScale}
              adminPin={adminPin}
              onChangeUiScale={setUiScale}
              onUpdateAdminPin={updateAdminPin}
              onClose={() => setAdminOpen(false)}
              onUpdateDatabase={handleUpdateDatabase}
              onResetDefaults={handleResetDefaults}
              onNotify={showToast}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
}

export default App;
