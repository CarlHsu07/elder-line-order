import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import {
  ACTIVE_VENDOR_STORAGE_KEY,
  CARTS_STORAGE_KEY,
  DATABASE_STORAGE_KEY,
  LAST_ORDERS_STORAGE_KEY,
  ORDER_HISTORY_STORAGE_KEY,
} from '../utils/storage';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary caught an error:', error, info);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleClearAndReload = () => {
    try {
      window.localStorage.removeItem(DATABASE_STORAGE_KEY);
      window.localStorage.removeItem(CARTS_STORAGE_KEY);
      window.localStorage.removeItem(LAST_ORDERS_STORAGE_KEY);
      window.localStorage.removeItem(ORDER_HISTORY_STORAGE_KEY);
      window.localStorage.removeItem(ACTIVE_VENDOR_STORAGE_KEY);
    } catch {
      // 忽略儲存清除失敗
    }
    window.location.reload();
  };

  override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-100 p-4">
        <div className="w-full max-w-md rounded-3xl border-2 border-slate-300 bg-white p-6 text-center shadow-xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
            <AlertTriangle className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-950">畫面暫時出現狀況</h1>
          <p className="mt-2 text-lg font-medium leading-relaxed text-slate-700">
            別擔心，點擊下方按鈕即可恢復正常畫面。
          </p>

          <button
            type="button"
            onClick={this.handleReload}
            className="mt-5 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-4 text-xl font-extrabold text-white shadow-sm hover:bg-emerald-800"
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
            <span>重新整理畫面</span>
          </button>

          <button
            type="button"
            onClick={this.handleClearAndReload}
            className="mt-3 flex min-h-[46px] w-full items-center justify-center rounded-2xl border-2 border-slate-300 bg-slate-50 px-4 text-base font-bold text-slate-700 hover:bg-slate-100"
          >
            若重整無效，點此重置資料並重新載入
          </button>
        </div>
      </div>
    );
  }
}
