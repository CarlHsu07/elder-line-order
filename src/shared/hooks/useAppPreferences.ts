import { useCallback, useEffect, useState } from 'react';
import type { UiScale } from '../types/order';
import {
  ADMIN_PIN_STORAGE_KEY,
  UI_SCALE_STORAGE_KEY,
  loadAdminPin,
  loadUiScale,
  saveAdminPin,
  saveUiScale,
} from '../utils/storage';

export function useAppPreferences() {
  const [uiScale, setUiScale] = useState<UiScale>(() => loadUiScale());
  const [adminPin, setAdminPinState] = useState<string | null>(() => loadAdminPin());

  useEffect(() => {
    saveUiScale(uiScale);
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.uiScale = uiScale;
    }
  }, [uiScale]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === UI_SCALE_STORAGE_KEY) {
        setUiScale(loadUiScale());
      } else if (event.key === ADMIN_PIN_STORAGE_KEY) {
        setAdminPinState(loadAdminPin());
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const updateAdminPin = useCallback((pin: string | null): boolean => {
    const ok = saveAdminPin(pin);
    if (ok) {
      setAdminPinState(pin);
    }
    return ok;
  }, []);

  return {
    uiScale,
    setUiScale,
    adminPin,
    updateAdminPin,
  };
}
