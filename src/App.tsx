import { Settings } from 'lucide-react';
import { useState } from 'react';
import { AdminModal } from './components/AdminModal';
import { ConfirmModal } from './components/ConfirmModal';
import { LinePreviewBar } from './components/LinePreviewBar';
import { MenuGrid } from './components/MenuGrid';
import { OrderCart } from './components/OrderCart';
import { VendorTabs } from './components/VendorTabs';
import { VENDOR_THEMES } from './data/defaultVendors';
import { useOrderApp } from './hooks/useOrderApp';

export function App() {
  const {
    database,
    vendors,
    activeVendor,
    activeVendorId,
    setActiveVendorId,
    carts,
    activeCart,
    toast,
    showToast,
    addMenuItemToCart,
    adjustItemQuantity,
    toggleItemTag,
    clearActiveCart,
    updateDatabase,
    resetToDefaultDatabase,
  } = useOrderApp();

  const [adminOpen, setAdminOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const theme = VENDOR_THEMES[activeVendor.themeColor] ?? VENDOR_THEMES.emerald;

  return (
    <div className="min-h-dvh bg-slate-200">
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col bg-slate-50 shadow-2xl">
        {/* 頂部大字體 Toast 提示條 */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`pointer-events-none fixed top-20 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl px-5 py-3.5 text-center text-xl font-extrabold text-white shadow-xl ${
              toast.type === 'error' ? 'bg-rose-700' : 'bg-slate-900'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* 頂部廠商主題標題列 */}
        <header className={`${theme.headerBg} px-4 py-3.5 text-white transition-colors`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-3xl leading-none" aria-hidden="true">
                {activeVendor.icon || '🏪'}
              </span>
              <div className="min-w-0">
                <h1 className="truncate text-2xl font-extrabold leading-tight">
                  {activeVendor.name}
                </h1>
                <p className="text-base font-semibold text-white/95">
                  點菜 ➔ 微調數量 ➔ 一鍵傳 LINE
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="flex min-h-[52px] shrink-0 items-center gap-1.5 rounded-2xl bg-white/95 px-3.5 text-lg font-extrabold text-slate-900 shadow-xs transition hover:bg-white active:scale-[0.98]"
            >
              <Settings className="h-5 w-5" aria-hidden="true" />
              <span>維護菜單</span>
            </button>
          </div>
        </header>

        {/* 模組 A：頂部多廠商大按鈕切換列 */}
        <VendorTabs
          vendors={vendors}
          activeVendorId={activeVendorId}
          carts={carts}
          onSelectVendor={setActiveVendorId}
        />

        {/* 主操作區：品項點選區 + 已選清單 */}
        <main className="flex-1">
          <MenuGrid
            vendor={activeVendor}
            cartItems={activeCart}
            onAddItem={addMenuItemToCart}
          />

          <OrderCart
            vendor={activeVendor}
            cartItems={activeCart}
            onAdjustQuantity={adjustItemQuantity}
            onToggleTag={toggleItemTag}
            onRequestClear={() => setClearConfirmOpen(true)}
          />
        </main>

        {/* 模組 D：底部固定預覽與一鍵傳 LINE / 複製 */}
        <LinePreviewBar
          vendor={activeVendor}
          cartItems={activeCart}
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

        {/* 模組 E：家屬維護後台 */}
        {adminOpen && (
          <AdminModal
            open={adminOpen}
            database={database}
            initialVendorId={activeVendorId}
            onClose={() => setAdminOpen(false)}
            onUpdateDatabase={updateDatabase}
            onResetDefaults={resetToDefaultDatabase}
            onNotify={showToast}
          />
        )}
      </div>
    </div>
  );
}

export default App;
