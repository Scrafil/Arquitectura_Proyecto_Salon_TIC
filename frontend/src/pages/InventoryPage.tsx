import { InventoryList } from '@/components/inventory/InventoryList';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Plus, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function InventoryPage() {
  const { isAdmin } = useAuth();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Inventario</h1>
          <p className="text-muted-foreground">
            {isAdmin
              ? 'Gestiona los ítems de stock tecnológico del salón TIC.'
              : 'Consulta el stock y la disponibilidad de los ítems.'}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/dashboard">
            <Button variant="outline" asChild>
              <a className="flex items-center gap-2">
                <ArrowLeft className="h-4 w-4" />
                Volver al inicio
              </a>
            </Button>
          </Link>
          {isAdmin && (
            <Button asChild>
              <a href="#">
                <Plus className="h-4 w-4" />
                Nuevo ítem
              </a>
            </Button>
          )}
        </div>
      </div>
      <InventoryList />
    </div>
  );
}
