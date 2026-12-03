import { InventoryList } from '@/components/inventory/InventoryList';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export function InventoryPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Inventario</h1>
          <p className="text-muted-foreground">Gestión de ítems de stock tecnológico del salón TIC.</p>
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
        </div>
      </div>
      <InventoryList />
    </div>
  );
}
