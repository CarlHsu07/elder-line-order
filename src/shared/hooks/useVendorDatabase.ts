import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_VENDORS } from '../data/defaultVendors';
import type { AppDatabase, Vendor } from '../types/order';
import {
  ACTIVE_VENDOR_STORAGE_KEY,
  DATABASE_STORAGE_KEY,
  cloneDefaultDatabase,
  loadActiveVendorId,
  loadDatabase,
  saveActiveVendorId,
  saveDatabase,
} from '../utils/storage';

function resolveFallbackVendor(): Vendor {
  const fallback = DEFAULT_VENDORS[0];
  if (fallback) return fallback;
  return {
    id: 'fallback',
    name: '預設廠商',
    icon: '🏪',
    themeColor: 'emerald',
    headerTemplate: '',
    footerTemplate: '',
    items: [],
  };
}

export function useVendorDatabase() {
  const [database, setDatabase] = useState<AppDatabase>(() => loadDatabase());
  const [activeVendorId, setActiveVendorId] = useState<string>(() => {
    const fallback = database.vendors[0]?.id ?? DEFAULT_VENDORS[0]?.id ?? '';
    const saved = loadActiveVendorId(fallback);
    return database.vendors.some((v) => v.id === saved) ? saved : fallback;
  });
  const databaseRef = useRef<AppDatabase>(database);

  useEffect(() => {
    databaseRef.current = database;
    saveDatabase(database);
  }, [database]);

  useEffect(() => {
    saveActiveVendorId(activeVendorId);
  }, [activeVendorId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === DATABASE_STORAGE_KEY) {
        const nextDb = loadDatabase();
        databaseRef.current = nextDb;
        setDatabase(nextDb);
        setActiveVendorId((prevId) =>
          nextDb.vendors.some((v) => v.id === prevId) ? prevId : (nextDb.vendors[0]?.id ?? ''),
        );
      } else if (event.key === ACTIVE_VENDOR_STORAGE_KEY && event.newValue) {
        const nextId = event.newValue;
        if (databaseRef.current.vendors.some((v) => v.id === nextId)) {
          setActiveVendorId(nextId);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const activeVendor: Vendor = useMemo(() => {
    return (
      database.vendors.find((v) => v.id === activeVendorId) ??
      database.vendors[0] ??
      resolveFallbackVendor()
    );
  }, [database.vendors, activeVendorId]);

  const updateDatabase = useCallback((nextDb: AppDatabase) => {
    setDatabase(nextDb);
    setActiveVendorId((prevId) =>
      nextDb.vendors.some((v) => v.id === prevId) ? prevId : (nextDb.vendors[0]?.id ?? ''),
    );
  }, []);

  const resetToDefaultDatabase = useCallback((): AppDatabase => {
    const freshDb = cloneDefaultDatabase();
    setDatabase(freshDb);
    setActiveVendorId(freshDb.vendors[0]?.id ?? '');
    return freshDb;
  }, []);

  return {
    database,
    vendors: database.vendors,
    activeVendor,
    activeVendorId: activeVendor.id,
    setActiveVendorId,
    updateDatabase,
    resetToDefaultDatabase,
  };
}
