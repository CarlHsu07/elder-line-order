import { ClipboardList, Copy, RotateCcw, Send, Trash2, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { ConfirmModal } from '../../../shared/components/ConfirmModal';
import { useModalA11y } from '../../../shared/hooks/useModalA11y';
import type { OrderRecord, Vendor } from '../../../shared/types/order';
import { formatDateHeading, formatShortTime } from '../../../shared/utils/date';
import { MAX_ORDER_HISTORY } from '../../../shared/utils/storage';

interface OrderHistoryModalProps {
  open: boolean;
  records: OrderRecord[];
  todayDateKey: string;
  vendors: Vendor[];
  onClose: () => void;
  onReorder: (record: OrderRecord) => void;
  onDeleteRecord: (recordId: string) => void;
  onClearAll: () => void;
}

interface RecordGroup {
  dateKey: string;
  heading: string;
  items: OrderRecord[];
}

export function OrderHistoryModal({
  open,
  records,
  todayDateKey,
  vendors,
  onClose,
  onReorder,
  onDeleteRecord,
  onClearAll,
}: OrderHistoryModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  useModalA11y(open, onClose, dialogRef);

  const vendorIdSet = useMemo(() => new Set(vendors.map((v) => v.id)), [vendors]);

  const groups = useMemo<RecordGroup[]>(() => {
    const map = new Map<string, OrderRecord[]>();
    for (const record of records) {
      const list = map.get(record.dateKey);
      if (list) {
        list.push(record);
      } else {
        map.set(record.dateKey, [record]);
      }
    }
    return Array.from(map.entries()).map(([dateKey, items]) => ({
      dateKey,
      heading: formatDateHeading(dateKey, todayDateKey),
      items,
    }));
  }, [records, todayDateKey]);

  if (!open) return null;

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="anim-sheet-up fixed inset-0 z-40 flex flex-col bg-slate-100 outline-none"
      role="dialog"
      aria-modal="true"
      aria-label="訂貨紀錄"
    >
      {/* 頂部標題列 */}
      <header className="border-b-2 border-slate-300 bg-slate-900 px-3.5 py-3 text-white">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h2 className="flex items-center gap-1.5 truncate text-xl font-extrabold">
              <ClipboardList className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>訂貨紀錄</span>
            </h2>
            <p className="truncate text-sm font-medium text-slate-200">
              共 {records.length} 筆（最多保留最近 {MAX_ORDER_HISTORY} 筆）
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-2xl bg-white px-3.5 text-lg font-extrabold text-slate-900 hover:bg-slate-200 whitespace-nowrap"
          >
            <X className="h-5 w-5" aria-hidden="true" />
            <span>關閉</span>
          </button>
        </div>
      </header>

      {/* 內容捲動區 */}
      <div className="flex-1 overflow-y-auto px-3.5 py-4">
        <div className="mx-auto max-w-lg space-y-5 pb-8">
          {records.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-white p-6 text-center shadow-xs">
              <p className="text-xl font-extrabold text-slate-900">目前還沒有訂貨紀錄</p>
              <p className="mt-2 text-base font-medium leading-relaxed text-slate-700">
                只要按下「傳送到 LINE」或「複製文字」，系統就會自動記在這裡，方便下午核對送菜或下次再訂同一組。
              </p>
            </div>
          ) : (
            <>
              {groups.map((group) => (
                <section key={group.dateKey} aria-label={`${group.heading}的訂貨紀錄`}>
                  <div className="mb-2 flex items-center justify-between gap-2 px-1">
                    <h3 className="text-lg font-extrabold text-slate-900">{group.heading}</h3>
                    <span className="text-sm font-bold text-slate-600">
                      {group.items.length} 筆
                    </span>
                  </div>

                  <div className="space-y-3">
                    {group.items.map((record) => {
                      const timeText = formatShortTime(record.sentAt);
                      const vendorExists = vendorIdSet.has(record.vendorId);
                      const isLine = record.channel === 'line';

                      return (
                        <article
                          key={record.id}
                          className="rounded-2xl border-2 border-slate-300 bg-white p-3.5 shadow-xs"
                        >
                          {/* 標題列：廠商 + 時間 + 方式 */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 flex-1 items-center gap-1.5">
                              <span className="shrink-0 text-xl leading-none" aria-hidden="true">
                                {record.vendorIcon || '🏪'}
                              </span>
                              <span className="min-w-0 truncate text-lg font-extrabold text-slate-950">
                                {record.vendorName}
                              </span>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
                              {timeText && (
                                <span className="text-sm font-bold text-slate-700">{timeText}</span>
                              )}
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                                  isLine
                                    ? 'bg-emerald-100 text-emerald-900'
                                    : 'bg-blue-100 text-blue-900'
                                }`}
                              >
                                {isLine ? (
                                  <Send className="h-3 w-3" aria-hidden="true" />
                                ) : (
                                  <Copy className="h-3 w-3" aria-hidden="true" />
                                )}
                                <span>{isLine ? 'LINE' : '複製'}</span>
                              </span>
                            </div>
                          </div>

                          {/* 完整訂貨內容 */}
                          <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                            <pre className="whitespace-pre-wrap break-words font-sans text-lg font-bold leading-relaxed text-slate-950">
                              {record.message}
                            </pre>
                          </div>

                          {/* 操作列 */}
                          <div className="mt-3 flex items-center gap-2">
                            <button
                              type="button"
                              disabled={!vendorExists}
                              onClick={() => onReorder(record)}
                              className={`flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-base font-extrabold transition whitespace-nowrap ${
                                vendorExists
                                  ? 'bg-emerald-700 text-white hover:bg-emerald-800 active:bg-emerald-900'
                                  : 'cursor-not-allowed bg-slate-200 text-slate-500'
                              }`}
                            >
                              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>{vendorExists ? '再訂這組' : '廠商已刪除'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onDeleteRecord(record.id)}
                              aria-label={`刪除 ${record.vendorName} ${timeText} 紀錄`}
                              className="flex min-h-[46px] shrink-0 items-center justify-center gap-1 rounded-xl border-2 border-rose-300 bg-rose-50 px-3 text-base font-bold text-rose-800 transition hover:bg-rose-100 active:bg-rose-200 whitespace-nowrap"
                            >
                              <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>刪除</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setClearConfirmOpen(true)}
                  className="flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-rose-300 bg-rose-50 px-4 text-base font-extrabold text-rose-800 transition hover:bg-rose-100 active:bg-rose-200"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>清空全部訂貨紀錄</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <ConfirmModal
        open={clearConfirmOpen}
        danger
        title="確定清空全部訂貨紀錄？"
        message={`這會刪除全部 ${records.length} 筆訂貨紀錄，並且無法復原。目前的廠商菜單與購物車不會受影響。`}
        confirmText="確定清空"
        cancelText="先不要"
        onConfirm={() => {
          onClearAll();
          setClearConfirmOpen(false);
        }}
        onCancel={() => setClearConfirmOpen(false)}
      />
    </div>
  );
}

export default OrderHistoryModal;
