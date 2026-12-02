/**
 * Diálogo de confirmación moderno para acciones destructivas.
 * Estilo Bold Signal: panel oscuro sobre overlay difuminado, sin adornos genéricos.
 */

import { useCallback } from 'react';

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning';
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'danger',
}: ConfirmDialogProps) {
  const handleConfirm = useCallback(() => {
    onConfirm();
    onClose();
  }, [onConfirm, onClose]);

  if (!open) return null;

  const isDanger = variant === 'danger';
  const confirmVariant = isDanger ? 'btn-danger' : 'btn-primary';

  return (
    <>
      <div className="dialog-overlay" onClick={onClose} />
      <div className="dialog-panel">
        <div className="dialog-title">{title}</div>
        <div className="dialog-message">{message}</div>
        <div style={{ display: 'flex', gap: 'var(--space-2)', justifyContent: 'flex-end' }}>
          <button onClick={onClose} className="btn btn-secondary btn-sm" style={{ flex: 1 }}>
            {cancelLabel}
          </button>
          <button onClick={handleConfirm} className={`btn ${confirmVariant} btn-sm`} style={{ flex: 1 }}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </>
  );
}
