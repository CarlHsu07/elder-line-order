import { Download, RotateCcw, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import type { AppDatabase } from '../../../shared/types/order';
import {
  exportDatabaseToJson,
  parseAndValidateDatabaseJson,
} from '../../../shared/utils/storage';

interface BackupSectionProps {
  database: AppDatabase;
  onImportSuccess: (nextDb: AppDatabase) => void;
  onRequestReset: () => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export function BackupSection({
  database,
  onImportSuccess,
  onRequestReset,
  onNotify,
}: BackupSectionProps) {
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportJson = () => {
    const jsonString = exportDatabaseToJson(database);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const dateStamp = `${year}-${month}-${day}`;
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

      onImportSuccess(result.data);
      onNotify('✅ 已成功匯入設定檔並更新菜單', 'success');
    } catch {
      const msg = '無法讀取所選檔案，請確認是否為有效的 .json 設定檔';
      setImportError(msg);
      onNotify(msg, 'error');
    }
  };

  return (
    <section className="space-y-3 rounded-3xl border-2 border-slate-300 bg-white p-3.5 shadow-xs">
      <h3 className="text-lg font-extrabold text-slate-950">4. 設定檔備份與還原</h3>
      <p className="text-sm font-medium text-slate-700">
        可將所有廠商與菜單匯出成 .json 檔案傳給家人手機匯入，快速完成同步。
      </p>

      {importError && (
        <div
          role="alert"
          className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-3 text-base font-bold text-rose-800"
        >
          匯入錯誤：{importError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={handleExportJson}
          className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 text-base font-bold text-white hover:bg-slate-800"
        >
          <Download className="h-5 w-5" aria-hidden="true" />
          <span>匯出設定檔 (.json)</span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border-2 border-slate-400 bg-slate-100 px-4 text-base font-bold text-slate-900 hover:bg-slate-200"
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
        onClick={onRequestReset}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-rose-300 bg-rose-50 px-4 text-base font-bold text-rose-800 hover:bg-rose-100"
      >
        <RotateCcw className="h-5 w-5" aria-hidden="true" />
        <span>還原預設廠商與菜單</span>
      </button>
    </section>
  );
}
