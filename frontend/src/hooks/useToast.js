/**
 * src/hooks/useToast.js
 *
 * Lightweight toast notification state.
 * Returns { toasts, pushToast, dismissToast }.
 *
 * Each toast: { id, message, kind: 'ok' | 'bad' | 'warn' | 'info' }
 */
import { useState, useCallback } from 'react';

let _seq = 0;

export function useToast() {
  const [toasts, setToasts] = useState([]);

  const pushToast = useCallback((message, kind = 'info', durationMs = 4000) => {
    const id = ++_seq;
    setToasts((prev) => [...prev, { id, message, kind }]);

    // Auto-dismiss after durationMs
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, durationMs);

    return id;
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, pushToast, dismissToast };
}
