/**
 * Sistema de notificaciones toast moderno.
 * Estilo Bold Signal: colores semánticos sobre fondo oscuro, sin adornos genéricos.
 */

import { useState, useCallback, useEffect } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    toasts.forEach((toast) => {
      if (toast.duration && toast.duration > 0) {
        const timer = setTimeout(() => remove(toast.id), toast.duration);
        timers.push(timer);
      }
    });
    return () => timers.forEach((t) => clearTimeout(t));
  }, [toasts, remove]);

  const toastElements = toasts.map((toast) => {
    const typeClass = `toast-${toast.type}`;
    const iconMap: Record<ToastType, string> = {
      success: '✓',
      error: '✕',
      info: 'i',
      warning: '!',
    };

    return (
      <div key={toast.id} className={`toast ${typeClass}`}>
        <span className="toast-icon">{iconMap[toast.type]}</span>
        <div className="toast-content">
          <div className="toast-title">{toast.title}</div>
          {toast.message && <div className="toast-message">{toast.message}</div>}
        </div>
        <button className="toast-close" onClick={() => remove(toast.id)}>
          ✕
        </button>
      </div>
    );
  });

  return (
    <div className="toast-container">{toastElements}</div>
  );
}

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const show = useCallback((type: ToastType, title: string, message?: string, duration?: number) => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, type, title, message, duration }]);
    return id;
  }, []);

  const success = useCallback((title: string, message?: string, duration?: number) =>
    show('success', title, message, duration),
    [show],
  );

  const error = useCallback((title: string, message?: string, duration?: number) =>
    show('error', title, message, duration),
    [show],
  );

  const info = useCallback((title: string, message?: string, duration?: number) =>
    show('info', title, message, duration),
    [show],
  );

  const warning = useCallback((title: string, message?: string, duration?: number) =>
    show('warning', title, message, duration),
    [show],
  );

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, show, success, error, info, warning, dismiss };
}
