import { useEffect, useRef, type RefObject } from 'react';

interface ModalEntry {
  onClose: () => void;
  getContainer: () => HTMLElement | null;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

const modalStack: ModalEntry[] = [];
let savedBodyOverflow: string | null = null;

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true',
  );
}

/**
 * 處理多層 Modal 開啟時的背景捲動鎖定、焦點還原、Tab 焦點限制與僅關閉最上層彈窗的 Escape 鍵行為
 */
export function useModalA11y(
  open: boolean,
  onClose: () => void,
  containerRef?: RefObject<HTMLElement | null>,
): void {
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
      getContainer: () => containerRef?.current ?? null,
    };
    modalStack.push(entry);

    const container = containerRef?.current;
    if (container && !container.contains(document.activeElement)) {
      container.focus({ preventScroll: true });
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const top = modalStack[modalStack.length - 1];
      if (top !== entry) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        entry.onClose();
        return;
      }

      if (event.key === 'Tab') {
        const currentContainer = entry.getContainer();
        if (!currentContainer) return;

        const focusables = getFocusableElements(currentContainer);
        if (focusables.length === 0) {
          event.preventDefault();
          currentContainer.focus({ preventScroll: true });
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (!first || !last) return;

        const active = document.activeElement;
        if (event.shiftKey) {
          if (active === first || !currentContainer.contains(active) || active === currentContainer) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !currentContainer.contains(active)) {
          event.preventDefault();
          first.focus();
        }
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
  }, [open, containerRef]);
}
