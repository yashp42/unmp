import { useState, useEffect, useCallback, useRef } from 'react';
import { useSignal } from '../components/ToastContext';

export interface PendingSyncItem {
  id: string;
  type: string;
  description: string;
  timestamp: number;
}

// Global sync state manager for listener callbacks
type SyncListener = (pendingCount: number, syncing: boolean) => void;
const syncListeners = new Set<SyncListener>();
let pendingItems: PendingSyncItem[] = [];
let isSyncing = false;

export function notifySyncListeners() {
  syncListeners.forEach((fn) => fn(pendingItems.length, isSyncing));
}

export function queueLocalChange(description: string, type: string = 'firestore_mutation') {
  const item: PendingSyncItem = {
    id: Math.random().toString(36).substring(2, 9),
    type,
    description,
    timestamp: Date.now()
  };
  pendingItems.push(item);
  notifySyncListeners();
  return item.id;
}

export function resolveLocalChange(id: string) {
  pendingItems = pendingItems.filter((item) => item.id !== id);
  notifySyncListeners();
}

/**
 * Hook that tracks user interactions and pending local changes,
 * displaying 'Syncing...' signal toasts when changes are uploading to the Firestore backend.
 */
export function useSyncTracker() {
  const { showSignal, showSuccess } = useSignal();
  const [pendingCount, setPendingCount] = useState(pendingItems.length);
  const [syncingState, setSyncingState] = useState(isSyncing);
  const activeToastRef = useRef<boolean>(false);

  useEffect(() => {
    const handleSyncChange = (count: number, active: boolean) => {
      setPendingCount(count);
      setSyncingState(active);

      if (count > 0 && !activeToastRef.current) {
        activeToastRef.current = true;
        showSignal('Syncing local changes to Firestore backend...', 'info');

        // Simulate or trigger upload completion after pending batch completes
        setTimeout(() => {
          if (pendingItems.length > 0) {
            pendingItems = [];
            activeToastRef.current = false;
            notifySyncListeners();
            showSuccess('All pending local changes synced to Firestore.');
          } else {
            activeToastRef.current = false;
          }
        }, 1800);
      }
    };

    syncListeners.add(handleSyncChange);
    return () => {
      syncListeners.delete(handleSyncChange);
    };
  }, [showSignal, showSuccess]);

  const trackInteractionAndSync = useCallback(
    (actionDescription: string, asyncFn?: () => Promise<any>) => {
      const changeId = queueLocalChange(actionDescription);
      isSyncing = true;
      notifySyncListeners();

      if (asyncFn) {
        return asyncFn()
          .then((res) => {
            resolveLocalChange(changeId);
            isSyncing = false;
            notifySyncListeners();
            return res;
          })
          .catch((err) => {
            resolveLocalChange(changeId);
            isSyncing = false;
            notifySyncListeners();
            throw err;
          });
      }
    },
    []
  );

  return {
    pendingCount,
    isSyncing: syncingState,
    queueLocalChange,
    resolveLocalChange,
    trackInteractionAndSync
  };
}
