import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

describe('App 整合測試（核心訂菜、方案 A 刪除復原、照上次再訂、防誤觸後台）', () => {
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

    // 方案 A：海茸在半斤時 [-] 按鈕應為 disabled
    const seaMinusBtn = screen.getByRole('button', { name: '海茸 減少 半' });
    expect(seaMinusBtn).toBeDisabled();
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

  it('複製文字後自動記憶上次訂購清單，清空後可一鍵「帶入上次訂購清單」', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /木耳/ }));
    await user.click(screen.getByRole('button', { name: /海茸/ }));

    await user.click(screen.getByRole('button', { name: '複製文字' }));

    // 清空清單
    await user.click(screen.getByRole('button', { name: '清空此家' }));
    await user.click(screen.getByRole('button', { name: '確定清空' }));
    expect(screen.getByText('已選清單（0 項）')).toBeInTheDocument();

    const restoreBtn = screen.getByRole('button', { name: /帶入上次訂購清單（2 項）/ });
    expect(restoreBtn).toBeInTheDocument();

    await user.click(restoreBtn);
    expect(screen.getByText('已選清單（2 項）')).toBeInTheDocument();
  });

  it('頁底維護入口需長按 2 秒才可解鎖，並支援品項上下排序與 4 位數 PIN 密碼鎖', async () => {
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
    expect(await screen.findByRole('dialog', { name: '家屬專用維護菜單後台' })).toBeInTheDocument();

    // 雙層彈窗 Escape 測試：打開還原確認彈窗後按 Escape，應只關閉確認彈窗而保留後台
    await user.click(screen.getByRole('button', { name: '還原預設廠商與菜單' }));
    expect(screen.getByRole('dialog', { name: '確定要還原預設菜單？' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: '確定要還原預設菜單？' })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: '家屬專用維護菜單後台' })).toBeInTheDocument();

    // 編輯廠商時將該廠商刪除，應關閉殘留編輯表單
    await user.click(screen.getByRole('button', { name: '編輯 大樹水果行' }));
    expect(screen.getByLabelText('廠商名稱')).toHaveValue('大樹水果行');
    await user.click(screen.getByRole('button', { name: '刪除 大樹水果行' }));
    await user.click(screen.getByRole('button', { name: '確定執行' }));
    expect(screen.queryByLabelText('廠商名稱')).not.toBeInTheDocument();
  });
});
