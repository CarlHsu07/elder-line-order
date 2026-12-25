import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

describe('App 整合測試（核心訂菜、方案 A 刪除復原、今日已訂與訂貨紀錄、防誤觸後台）', () => {
  beforeEach(() => {
    window.localStorage.clear();
    Object.defineProperty(window, 'isSecureContext', {
      value: true,
      configurable: true,
    });
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
      configurable: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('點選品項能依各別單位與跳動單位格式化輸出，並驗證方案 A 最小值鎖定', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /木耳/ }));
    const shiitakeMenuBtn = screen.getByRole('button', { name: /香菇.*每次 \+1斤/ });
    for (let i = 0; i < 5; i += 1) {
      await user.click(shiitakeMenuBtn);
    }
    await user.click(screen.getByRole('button', { name: /海茸/ }));

    // 展開底部預覽確認精準輸出
    await user.click(screen.getByRole('button', { name: /預覽：/ }));
    expect(screen.getByText(/木耳1斤\s+香菇5斤\s+海茸半斤/)).toBeInTheDocument();

    // 方案 A：海茸在半斤時 [-] 按鈕應為 disabled，且因 step=0.5 (<1) 應顯示 +1 鈕
    const seaMinusBtn = screen.getByRole('button', { name: '海茸 減少 半' });
    expect(seaMinusBtn).toBeDisabled();
    expect(screen.getByRole('button', { name: '海茸 增加 1' })).toBeInTheDocument();
  });

  it('獨立「刪除」按鈕可一鍵移除大數量品項並透過「復原」完整救回', async () => {
    const user = userEvent.setup();
    render(<App />);

    const shiitakeMenuBtn = screen.getByRole('button', { name: /香菇.*每次 \+1斤/ });
    await user.click(shiitakeMenuBtn);
    await user.click(shiitakeMenuBtn);
    await user.click(screen.getByRole('button', { name: '大朵' }));

    expect(screen.getByText('已選清單（1 項）')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '刪除 香菇' }));
    expect(screen.getByText('已選清單（0 項）')).toBeInTheDocument();
    expect(screen.getByText('已刪除「香菇」')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '復原' }));
    expect(screen.getByText('已選清單（1 項）')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '大朵' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('複製文字後顯示今日已訂標記、支援 Toast 快速清空、照上次再訂與訂貨紀錄重訂/刪除', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /木耳/ }));
    await user.click(screen.getByRole('button', { name: /海茸/ }));

    await user.click(screen.getByRole('button', { name: '複製文字' }));

    // 1. 廠商分頁應出現「今日已訂」標記，且上方出現今日已訂橫幅
    const vendorNav = screen.getByRole('navigation', { name: '廠商切換列' });
    expect(within(vendorNav).getByLabelText('今日已訂')).toBeInTheDocument();
    expect(screen.getByText(/今日已訂（\d{2}:\d{2}）/)).toBeInTheDocument();

    // 2. 送出後的 Toast 提供一鍵「清空此家」
    const toastStatus = screen.getByRole('status');
    await user.click(within(toastStatus).getByRole('button', { name: '清空此家' }));
    expect(screen.getByText('已選清單（0 項）')).toBeInTheDocument();

    // 3. 空清單時提供「帶入上次訂購清單」
    const restoreBtn = screen.getByRole('button', { name: /帶入上次訂購清單（2 項）/ });
    expect(restoreBtn).toBeInTheDocument();
    await user.click(restoreBtn);
    expect(screen.getByText('已選清單（2 項）')).toBeInTheDocument();

    // 4. 切換至別家廠商，再透過訂貨紀錄「再訂這組」切回香菇行並載入
    await user.click(within(vendorNav).getByRole('button', { name: /阿明蔬菜攤/ }));
    expect(screen.getByText('已選清單（0 項）')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /訂貨紀錄/ }));
    const historyDialog = await screen.findByRole('dialog', { name: '訂貨紀錄' });
    expect(within(historyDialog).getByText('今天')).toBeInTheDocument();
    expect(within(historyDialog).getByText(/木耳1斤\s+海茸半斤/)).toBeInTheDocument();

    await user.click(within(historyDialog).getByRole('button', { name: '再訂這組' }));
    expect(screen.queryByRole('dialog', { name: '訂貨紀錄' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: '山珍香菇行' })).toBeInTheDocument();
    expect(screen.getByText('已選清單（2 項）')).toBeInTheDocument();

    // 5. 再次打開訂貨紀錄並刪除單筆紀錄，確認今日已訂標記同步移除
    await user.click(screen.getByRole('button', { name: '查看紀錄' }));
    const historyDialogAgain = await screen.findByRole('dialog', { name: '訂貨紀錄' });
    await user.click(within(historyDialogAgain).getByRole('button', { name: /刪除 山珍香菇行/ }));
    expect(within(historyDialogAgain).getByText('目前還沒有訂貨紀錄')).toBeInTheDocument();
    await user.click(within(historyDialogAgain).getByRole('button', { name: '關閉' }));
    expect(within(vendorNav).queryByLabelText('今日已訂')).not.toBeInTheDocument();
  });

  it('跳動單位 step 大於 1 時不顯示 +1 按鈕，避免產生無法對齊的數量', async () => {
    window.localStorage.setItem(
      'elder_line_order_db_v1',
      JSON.stringify({
        version: 1,
        vendors: [
          {
            id: 'v-bulk',
            name: '大宗批發商',
            icon: '📦',
            themeColor: 'blue',
            items: [{ id: 'i-bulk', name: '紙箱', defaultUnit: '個', step: 5 }],
          },
        ],
      }),
    );

    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /紙箱/ }));
    expect(screen.getByRole('button', { name: '紙箱 減少 5' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '紙箱 增加 5' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '紙箱 增加 1' })).not.toBeInTheDocument();
  });

  it('頁底維護入口解鎖、品項排序、刪除編輯中品項清除草稿、JSON 匯入二次確認與 4 位數 PIN 密碼鎖', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 打開防誤觸彈窗（React.lazy）
    await user.click(screen.getByRole('button', { name: /家屬維護菜單/ }));
    const holdBtn = await screen.findByRole('button', { name: /按住 2 秒進入家屬維護/ });

    // 短按不解鎖
    fireEvent.pointerDown(holdBtn);
    fireEvent.pointerUp(holdBtn);
    expect(screen.getByText('請持續按住 2 秒不放即可進入')).toBeInTheDocument();

    // 持續按住 2 秒解鎖進入 AdminModal（React.lazy）
    vi.useFakeTimers();
    fireEvent.pointerDown(holdBtn);
    act(() => {
      vi.advanceTimersByTime(2100);
    });
    fireEvent.pointerUp(holdBtn);
    vi.useRealTimers();

    expect(await screen.findByRole('dialog', { name: '家屬專用維護菜單後台' })).toBeInTheDocument();

    // 品項排序：將海茸往上移
    await user.click(screen.getByRole('button', { name: '將 海茸 往上移' }));

    // 編輯品項時將該品項刪除，應清除殘留編輯表單
    await user.click(screen.getByRole('button', { name: '編輯 木耳' }));
    expect(screen.getByLabelText('品項名稱')).toHaveValue('木耳');
    await user.click(screen.getByRole('button', { name: '刪除 木耳' }));
    await user.click(screen.getByRole('button', { name: '確定執行' }));
    expect(screen.queryByLabelText('品項名稱')).not.toBeInTheDocument();

    // 設定 4 位數 PIN 密碼
    await user.type(screen.getByPlaceholderText('輸入 4 位數字'), '1688');
    await user.click(screen.getByRole('button', { name: '啟用密碼' }));
    expect(screen.getByText('維護入口保護：已啟用 4 位數密碼鎖')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '完成返回' }));

    // 重新點擊頁底入口應切換為 4 位數密碼鍵盤
    await user.click(screen.getByRole('button', { name: /家屬維護菜單/ }));
    expect(await screen.findByText('請輸入 4 位數家屬密碼進入')).toBeInTheDocument();

    for (const digit of ['1', '6', '8', '8']) {
      await user.click(screen.getByRole('button', { name: digit }));
    }
    const adminDialog = await screen.findByRole('dialog', { name: '家屬專用維護菜單後台' });

    // JSON 匯入需經二次確認才覆蓋
    const fileInput = adminDialog.querySelector('input[type="file"]');
    expect(fileInput).not.toBeNull();
    const importPayload = JSON.stringify({
      version: 1,
      vendors: [
        {
          id: 'v-imported',
          name: '匯入新菜攤',
          icon: '🥕',
          themeColor: 'amber',
          items: [{ id: 'i-carrot', name: '紅蘿蔔', defaultUnit: '斤', step: 1 }],
        },
      ],
    });
    const fakeFile = new File([importPayload], 'menu.json', { type: 'application/json' });
    await user.upload(fileInput as HTMLInputElement, fakeFile);

    const importConfirmDialog = await screen.findByRole('dialog', { name: '確定要匯入設定檔？' });
    expect(within(importConfirmDialog).getByText(/即將匯入 1 家廠商、共 1 個品項/)).toBeInTheDocument();

    // 取消匯入時保留原本廠商
    await user.click(within(importConfirmDialog).getByRole('button', { name: '取消' }));
    expect(screen.queryByText('匯入新菜攤')).not.toBeInTheDocument();

    // 再次上傳並確認匯入
    await user.upload(fileInput as HTMLInputElement, fakeFile);
    const importConfirmDialog2 = await screen.findByRole('dialog', { name: '確定要匯入設定檔？' });
    await user.click(within(importConfirmDialog2).getByRole('button', { name: '確定匯入' }));
    expect(screen.getByRole('heading', { level: 1, name: '匯入新菜攤' })).toBeInTheDocument();

    // 雙層彈窗 Escape 測試：打開還原確認彈窗後按 Escape，應只關閉確認彈窗而保留後台
    await user.click(screen.getByRole('button', { name: '還原預設廠商與菜單' }));
    expect(screen.getByRole('dialog', { name: '確定要還原預設菜單？' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: '確定要還原預設菜單？' })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: '家屬專用維護菜單後台' })).toBeInTheDocument();

    // 還原預設後再測試編輯廠商時刪除該廠商應關閉殘留編輯表單
    await user.click(screen.getByRole('button', { name: '還原預設廠商與菜單' }));
    await user.click(screen.getByRole('button', { name: '確定執行' }));
    await user.click(screen.getByRole('button', { name: '編輯 大樹水果行' }));
    expect(screen.getByLabelText('廠商名稱')).toHaveValue('大樹水果行');
    await user.click(screen.getByRole('button', { name: '刪除 大樹水果行' }));
    await user.click(screen.getByRole('button', { name: '確定執行' }));
    expect(screen.queryByLabelText('廠商名稱')).not.toBeInTheDocument();
  }, 15000);
});
