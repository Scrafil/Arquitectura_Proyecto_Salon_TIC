// Componente de notificaciones usando sonner
// En sonner v2, el componente se renderiza automáticamente al llamar toast()
import { toast as sonnerToast } from 'sonner';

export { sonnerToast as toast };

// Componente contenedor mínimo - sonner inyecta notificaciones al body automáticamente
export function Toast() {
  return null;
}
