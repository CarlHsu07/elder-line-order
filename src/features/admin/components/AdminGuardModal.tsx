import { ArrowLeft, Delete, Lock, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useModalA11y } from '../../../shared/hooks/useModalA11y';

interface AdminGuardModalProps {
  open: boolean;
  adminPin: string | null;
  onUnlock: () => void;
  onResetPin: () => void;
  onCancel: () => void;
}

const HOLD_UNLOCK_MS = 2000;
const HOLD_RESET_MS = 5000;
const TICK_MS = 50;

export function AdminGuardModal({
  open,
  adminPin,
  onUnlock,
  onResetPin,
  onCancel,
}: AdminGuardModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useModalA11y(open, onCancel, dialogRef);

  const [holdProgress, setHoldProgress] = useState(0);
  const [holdHint, setHoldHint] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [resetProgress, setResetProgress] = useState(0);

  const intervalRef = useRef<number | null>(null);
  const resetIntervalRef = useRef<number | null>(null);
  const holdingRef = useRef(false);
  const resettingRef = useRef(false);

  const stopHold = (showShortTapHint: boolean) => {
    const wasHolding = holdingRef.current;
    holdingRef.current = false;
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setHoldProgress(0);
    if (showShortTapHint && wasHolding) {
      setHoldHint('請持續按住 2 秒不放即可進入');
    }
  };

  const stopResetHold = () => {
    resettingRef.current = false;
    if (resetIntervalRef.current !== null) {
      window.clearInterval(resetIntervalRef.current);
      resetIntervalRef.current = null;
    }
    setResetProgress(0);
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
      if (resetIntervalRef.current !== null) window.clearInterval(resetIntervalRef.current);
    };
  }, []);

  if (!open) return null;

  const startHoldUnlock = () => {
    if (holdingRef.current) return;
    holdingRef.current = true;
    setHoldHint(null);
    let elapsed = 0;

    intervalRef.current = window.setInterval(() => {
      if (!holdingRef.current) return;
      elapsed += TICK_MS;
      const pct = Math.min(100, (elapsed / HOLD_UNLOCK_MS) * 100);
      setHoldProgress(pct);
      if (elapsed >= HOLD_UNLOCK_MS) {
        holdingRef.current = false;
        if (intervalRef.current !== null) {
          window.clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        setHoldProgress(0);
        onUnlock();
      }
    }, TICK_MS);
  };

  const startHoldResetPin = () => {
    if (resettingRef.current) return;
    resettingRef.current = true;
    let elapsed = 0;

    resetIntervalRef.current = window.setInterval(() => {
      if (!resettingRef.current) return;
      elapsed += TICK_MS;
      const pct = Math.min(100, (elapsed / HOLD_RESET_MS) * 100);
      setResetProgress(pct);
      if (elapsed >= HOLD_RESET_MS) {
        resettingRef.current = false;
        if (resetIntervalRef.current !== null) {
          window.clearInterval(resetIntervalRef.current);
          resetIntervalRef.current = null;
        }
        setResetProgress(0);
        setPinInput('');
        setPinError(null);
        onResetPin();
      }
    }, TICK_MS);
  };

  const handleDigitPress = (digit: string) => {
    if (!adminPin) return;
    setPinError(null);
    const next = (pinInput + digit).slice(0, 4);
    setPinInput(next);
    if (next.length === 4) {
      if (next === adminPin) {
        setPinInput('');
        onUnlock();
      } else {
        setPinError('密碼不正確，請重新輸入');
        setPinInput('');
      }
    }
  };

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="anim-fade-in fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs outline-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-guard-title"
    >
      <div className="anim-modal-pop w-full max-w-md rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-800">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="admin-guard-title" className="text-xl font-extrabold text-slate-950">
              家屬維護專區（防誤觸鎖定）
            </h2>
            <p className="mt-1 text-base font-medium leading-relaxed text-slate-700">
              此處用來修改菜單、單位與資料備份，平常點菜不需要進入。
            </p>
          </div>
        </div>

        {/* 最顯眼的主按鈕：讓誤觸的長輩一鍵退回 */}
        <button
          type="button"
          onClick={onCancel}
          className="mt-4 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-4 text-xl font-extrabold text-white shadow-sm transition hover:bg-emerald-800 active:bg-emerald-900"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          <span>返回訂菜畫面</span>
        </button>

        {/* 解鎖區 */}
        <div className="mt-5 border-t-2 border-slate-200 pt-4">
          {adminPin ? (
            <div>
              <p className="text-center text-base font-bold text-slate-800">
                請輸入 4 位數家屬密碼進入
              </p>

              {/* 4 格密碼指示 */}
              <div className="mt-3 flex justify-center gap-3" aria-label="密碼輸入進度">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 text-2xl font-extrabold ${
                      idx < pinInput.length
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-300 bg-slate-50 text-slate-400'
                    }`}
                  >
                    {idx < pinInput.length ? '●' : ''}
                  </div>
                ))}
              </div>

              {pinError && (
                <p
                  role="alert"
                  className="mt-2.5 rounded-xl bg-rose-100 px-3 py-2 text-center text-base font-bold text-rose-800"
                >
                  {pinError}
                </p>
              )}

              {/* 數字鍵盤 */}
              <div className="mt-3 grid grid-cols-3 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleDigitPress(d)}
                    className="min-h-[48px] rounded-xl border-2 border-slate-300 bg-slate-50 text-xl font-extrabold text-slate-900 hover:bg-slate-100 active:bg-slate-200"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setPinInput('');
                    setPinError(null);
                  }}
                  className="min-h-[48px] rounded-xl border-2 border-slate-300 bg-slate-100 text-base font-bold text-slate-800 hover:bg-slate-200"
                >
                  清除
                </button>
                <button
                  type="button"
                  onClick={() => handleDigitPress('0')}
                  className="min-h-[48px] rounded-xl border-2 border-slate-300 bg-slate-50 text-xl font-extrabold text-slate-900 hover:bg-slate-100 active:bg-slate-200"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => setPinInput((prev) => prev.slice(0, -1))}
                  aria-label="刪除一碼"
                  className="flex min-h-[48px] items-center justify-center rounded-xl border-2 border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200"
                >
                  <Delete className="h-5 w-5" />
                </button>
              </div>

              {/* 忘記密碼備援：長按 5 秒重置 */}
              <div className="mt-3">
                <button
                  type="button"
                  onPointerDown={startHoldResetPin}
                  onPointerUp={stopResetHold}
                  onPointerLeave={stopResetHold}
                  onPointerCancel={stopResetHold}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
                      e.preventDefault();
                      startHoldResetPin();
                    }
                  }}
                  onKeyUp={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      stopResetHold();
                    }
                  }}
                  className="relative min-h-[44px] w-full touch-none overflow-hidden rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-bold text-slate-700 select-none"
                >
                  <span
                    className="absolute inset-y-0 left-0 bg-rose-200 transition-[width] duration-75"
                    style={{ width: `${resetProgress}%` }}
                  />
                  <span className="relative z-10">
                    {resetProgress > 0
                      ? `重設密碼中 (${Math.ceil(((100 - resetProgress) / 100) * 5)} 秒)...`
                      : '忘記密碼？持續按住 5 秒清除密碼'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div>
              <button
                type="button"
                onPointerDown={startHoldUnlock}
                onPointerUp={() => stopHold(true)}
                onPointerLeave={() => stopHold(false)}
                onPointerCancel={() => stopHold(false)}
                onContextMenu={(e) => e.preventDefault()}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
                    e.preventDefault();
                    startHoldUnlock();
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    stopHold(true);
                  }
                }}
                className="relative flex min-h-[54px] w-full touch-none select-none items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-slate-400 bg-slate-100 px-4 text-lg font-extrabold text-slate-900 transition active:scale-[0.99]"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 bg-amber-300/85 transition-[width] duration-75"
                  style={{ width: `${holdProgress}%` }}
                />
                <ShieldCheck className="relative z-10 h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="relative z-10">
                  {holdProgress > 0
                    ? `解鎖中... ${Math.round(holdProgress)}%`
                    : '按住 2 秒進入家屬維護'}
                </span>
              </button>

              <p className="mt-2 text-center text-sm font-bold text-slate-700">
                {holdHint ?? '需持續按住 2 秒不放，避免長輩不小心點入'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminGuardModal;
