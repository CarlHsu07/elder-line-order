import { Lock } from 'lucide-react';
import { useState } from 'react';
import { AdminGuardModal } from './components/AdminGuardModal';
import { AdminModal } from './components/AdminModal';
import { ConfirmModal } from './components/ConfirmModal';
import { LinePreviewBar } from './components/LinePreviewBar';
import { MenuGrid } from './components/MenuGrid';
import { OrderCart } from './components/OrderCart';
import { VendorTabs } from './components/VendorTabs';
import { VENDOR_THEMES } from './data/defaultVendors';
import { useOrderApp } from './hooks/useOrderApp';
import type { UiScale } from './types/order';

const SCALE_OPTIONS: { value: UiScale; label: string }[] = [
  { value: 'sm', label: '精巧' },
  { value: 'md', label: '標準' },
  { value: 'lg', label: '大字' },
];

export function App() {
  const {
    database,
    vendors,
    activeVendor,
    activeVendorId,
    setActiveVendorId,
    carts,
    activeCart,
    uiScale,
    setUiScale,
    adminPin,
    updateAdminPin,
    toast,
    showToast,
    addMenuItemToCart,
    adjustItemQuantity,
    removeItemFromCart,
    toggleItemTag,
    clearActiveCart,
    updateDatabase,
    resetToDefaultDatabase,
  } = useOrderApp();

  const [sizePickerOpen, setSizePickerOpen] = useState(false);
  const [guardOpen, setGuardOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const theme = VENDOR_THEMES[activeVendor.themeColor] ?? VENDOR_THEMES.emerald;

  return (
    <div className="min-h-dvh bg-slate-200">
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col bg-slate-50 shadow-2xl">
        {/* 頂部大字體 Toast 提示條（含單品刪除復原按鈕） */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`pointer-events-none fixed top-20 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl px-4 py-3 text-lg font-extrabold text-white shadow-xl ${
              toast.type === 'error' ? 'bg-rose-700' : 'bg-slate-900'
            }`}
          >
            <span className="min-w-0 flex-1 break-words text-center">{toast.text}</span>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={toast.onAction}
                className="pointer-events-auto shrink-0 rounded-xl bg-amber-400 px-3.5 py-1.5 text-base font-extrabold text-slate-950 hover:bg-amber-300 active:bg-amber-500 whitespace-nowrap"
              >
                {toast.actionLabel}
              </button>
            )}
          </div>
        )}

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

        {/* 模組 A：頂部多廠商大按鈕切換列 */}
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
            onAdjustQuantity={adjustItemQuantity}
            onRemoveItem={removeItemFromCart}
            onToggleTag={toggleItemTag}
            onRequestClear={() => setClearConfirmOpen(true)}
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

        {/* 維護入口防誤觸保護彈窗 */}
        {guardOpen && (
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
        )}

        {/* 模組 E：家屬維護後台 */}
        {adminOpen && (
          <AdminModal
            open={adminOpen}
            database={database}
            initialVendorId={activeVendorId}
            uiScale={uiScale}
            adminPin={adminPin}
            onChangeUiScale={setUiScale}
            onUpdateAdminPin={updateAdminPin}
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
