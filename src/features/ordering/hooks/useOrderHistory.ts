import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { OrderChannel, OrderItem, OrderRecord, Vendor } from '../../../shared/types/order';
import { getLocalDateKey } from '../../../shared/utils/date';
import {
  MAX_ORDER_HISTORY,
  ORDER_HISTORY_STORAGE_KEY,
  loadOrderHistory,
  saveOrderHistory,
} from '../../../shared/utils/storage';

interface AddOrderRecordParams {
  vendor: Vendor;
  items: OrderItem[];
  message: string;
  channel: OrderChannel;
}

function createOrderRecordId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `order-${crypto.randomUUID()}`;
  }
  return `order-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function useOrderHistory() {
  const [orderHistory, setOrderHistory] = useState<OrderRecord[]>(() => loadOrderHistory());
  const [todayDateKey, setTodayDateKey] = useState<string>(() => getLocalDateKey());
  const lastHydratedHistoryRef = useRef<OrderRecord[] | null>(null);

  useEffect(() => {
    if (lastHydratedHistoryRef.current === orderHistory) {
      lastHydratedHistoryRef.current = null;
      return;
    }
    saveOrderHistory(orderHistory);
  }, [orderHistory]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === ORDER_HISTORY_STORAGE_KEY) {
        const nextHistory = loadOrderHistory();
        lastHydratedHistoryRef.current = nextHistory;
        setOrderHistory(nextHistory);
      }
    };

    const refreshTodayKey = () => {
      setTodayDateKey(getLocalDateKey());
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshTodayKey();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('focus', refreshTodayKey);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('focus', refreshTodayKey);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const todayLatestByVendor = useMemo(() => {
    const map = new Map<string, OrderRecord>();
    for (const record of orderHistory) {
      if (record.dateKey === todayDateKey && !map.has(record.vendorId)) {
        map.set(record.vendorId, record);
      }
    }
    return map;
  }, [orderHistory, todayDateKey]);

  const sentTodayVendorIds = useMemo<ReadonlySet<string>>(() => {
    return new Set(todayLatestByVendor.keys());
  }, [todayLatestByVendor]);

  const todayCount = useMemo(() => {
    return orderHistory.filter((record) => record.dateKey === todayDateKey).length;
  }, [orderHistory, todayDateKey]);

  const addOrderRecord = useCallback(
    ({ vendor, items, message, channel }: AddOrderRecordParams) => {
      if (items.length === 0 || !message.trim()) return;

      const now = new Date();
      const dateKey = getLocalDateKey(now);
      const record: OrderRecord = {
        id: createOrderRecordId(),
        vendorId: vendor.id,
        vendorName: vendor.name,
        ...(vendor.icon ? { vendorIcon: vendor.icon } : {}),
        sentAt: now.toISOString(),
        dateKey,
        message,
        items: items.map((item) => ({
          ...item,
          selectedTags: [...item.selectedTags],
        })),
        channel,
      };

      setTodayDateKey(dateKey);
      setOrderHistory((prev) => [record, ...prev].slice(0, MAX_ORDER_HISTORY));
    },
    [],
  );

  const deleteOrderRecord = useCallback((recordId: string) => {
    setOrderHistory((prev) => prev.filter((record) => record.id !== recordId));
  }, []);

  const clearOrderHistory = useCallback(() => {
    setOrderHistory([]);
  }, []);

  return {
    orderHistory,
    todayDateKey,
    todayLatestByVendor,
    sentTodayVendorIds,
    todayCount,
    addOrderRecord,
    deleteOrderRecord,
    clearOrderHistory,
  };
}
