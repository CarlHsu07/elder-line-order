import { useEffect, useRef } from 'react';

interface ModalEntry {
  onClose: () => void;
}

const modalStack: ModalEntry[] = [];
let savedBodyOverflow: string | null = null;

/**
 * 處理多層 Modal 開啟時的背景捲動鎖定、焦點還原與僅關閉最上層彈窗的 Escape 鍵行為
 */
export function useModalA11y(open: boolean, onClose: () => void): void {
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;

    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    if (modalStack.length === 0) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }

    const entry: ModalEntry = {
      onClose: () => onCloseRef.current(),
    };
    modalStack.push(entry);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const top = modalStack[modalStack.length - 1];
      if (top === entry) {
        event.preventDefault();
        entry.onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      const idx = modalStack.indexOf(entry);
      if (idx !== -1) {
        modalStack.splice(idx, 1);
      }
      if (modalStack.length === 0) {
        document.body.style.overflow = savedBodyOverflow ?? '';
        savedBodyOverflow = null;
      }
      if (previousFocus && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, [open]);
}
