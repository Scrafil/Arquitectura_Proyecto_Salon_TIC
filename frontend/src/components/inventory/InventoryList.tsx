import { useState, useEffect } from 'react';
import { useInventory } from '@/hooks/useInventory';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { SkeletonText } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { Plus, Search, X, RefreshCcw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function InventoryList() {
  const { isAdmin } = useAuth();
  const { data: items, loading, error, load, loadAvailable, create, remove } = useInventory();
  const [showAvailableOnly, setShowAvailableOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [newItem, setNewItem] = useState<CreateInventoryForm>({
    name: '',
    internal_code: '',
    category_id: '',
    total_quantity: '',
  });
  const [openCreate, setOpenCreate] = useState(false);

  useEffect(() => {
    load();
  }, [load]);

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create({
        name: newItem.name,
        internal_code: newItem.internal_code || undefined,
        category_id: parseInt(newItem.category_id, 10),
        total_quantity: parseInt(newItem.total_quantity, 10),
      });
      setNewItem({ name: '', internal_code: '', category_id: '', total_quantity: '' });
      setOpenCreate(false);
      load();
    } catch (err: any) {
      // Error ya está en el estado del hook
    }
  };

  const filtered = items
    .filter((i) => (showAvailableOnly ? i.available_quantity > 0 : true))
    .filter((i) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        i.name.toLowerCase().includes(q) ||
        i.internal_code?.toLowerCase().includes(q) ||
        i.category?.name?.toLowerCase().includes(q)
      );
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="w-full lg:w-1/2">
          <Input
            placeholder="Buscar ítem, código o categoría..."
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            leftIcon={<Search className="h-4 w-4 text-muted-foreground" />}
          />
        </div>
        <div className="flex gap-2 w-full lg:w-1/2">
          <button
            onClick={() => setShowAvailableOnly((v) => !v)}
            className="flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm font-medium transition-colors hover:bg-accent"
          >
            {showAvailableOnly ? 'Mostrar todo' : 'Solo disponibles'}
          </button>
          <button
            onClick={() => loadAvailable()}
            className="rounded-md p-2 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            title="Recargar disponibles"
          >
            <RefreshCcw className="h-4 w-4" />
          </button>
          {isAdmin && (
            <button
              onClick={() => setOpenCreate(true)}
              className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" />
              Registrar ítem
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/50 bg-destructive/20 p-4 text-destructive text-sm">
          {error.message}
        </div>
      )}

      <div className="rounded-xl border border-input bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left pb-3 font-medium text-muted-foreground uppercase tracking-wider">Nombre</th>
                <th className="text-right pb-3 font-medium text-muted-foreground uppercase tracking-wider pr-4">Código</th>
                <th className="text-left pb-3 font-medium text-muted-foreground uppercase tracking-wider">Categoría</th>
                <th className="text-right pb-3 font-medium text-muted-foreground uppercase tracking-wider pr-4">Total</th>
                <th className="text-right pb-3 font-medium text-muted-foreground uppercase tracking-wider pr-4">Disponible</th>
                <th className="text-left pb-3 font-medium text-muted-foreground uppercase tracking-wider">Registrado</th>
                <th className="text-left pb-3 font-medium text-muted-foreground uppercase tracking-wider">Estado</th>
                {isAdmin && <th className="text-right pb-3 font-medium text-muted-foreground uppercase tracking-wider pr-4">Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 8 : 7} className="h-32 p-6 text-center">
                    <SkeletonText className="w-full" />
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 8 : 7} className="h-48 p-6 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                      {error ? (
                        <>
                          <h3 className="font-medium text-foreground">Error cargando inventario</h3>
                          <p className="text-sm">{error.message}</p>
                        </>
                      ) : showAvailableOnly ? (
                        <>
                          <h3 className="font-medium text-foreground">No hay ítems disponibles</h3>
                          <p className="text-sm">Prueba desactivar el filtro o registra nuevo stock.</p>
                        </>
                      ) : searchQuery ? (
                        <>
                          <h3 className="font-medium text-foreground">No se encontraron resultados</h3>
                          <p className="text-sm">Prueba con otro término de búsqueda.</p>
                        </>
                      ) : (
                        <>
                          <h3 className="font-medium text-foreground">Inventario vacío</h3>
                          <p className="text-sm">Registra el primer ítem de stock tecnológico.</p>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="border-b border-border last:border-0">
                    <td className="p-4">{item.name}</td>
                    <td className="text-right pr-4 font-mono text-sm tabular-nums">
                      {item.internal_code ?? '—'}
                    </td>
                    <td className="p-4">{item.category?.name ?? 'Sin categoría'}</td>
                    <td className="text-right pr-4 font-mono text-sm tabular-nums">
                      {item.total_quantity}
                    </td>
                    <td className={`text-right pr-4 font-mono text-sm font-medium tabular-nums ${item.available_quantity <= 0 ? 'text-destructive' : ''}`}>
                      {item.available_quantity}
                    </td>
                    <td className="p-4 font-mono text-sm tabular-nums text-muted-foreground">
                      {format(new Date(item.registered_at), 'dd/MM/yyyy HH:mm')}
                    </td>
                    <td className="p-4">
                      <Badge variant={item.available_quantity <= 0 ? 'destructive' : 'success'}>
                        {item.available_quantity <= 0 ? 'Sin stock' : 'Disponible'}
                      </Badge>
                    </td>
                    {isAdmin && (
                      <td className="text-right pr-4">
                        <button
                          onClick={() => remove(item.id)}
                          aria-label={`Eliminar ${item.name}`}
                          className="inline-flex h-9 items-center justify-center rounded-md px-3 text-destructive hover:bg-destructive/10"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {openCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 backdrop-blur-sm">
          <div className="rounded-xl border border-input bg-card shadow-lg p-6 w-full max-w-md">
            <div className="pb-3">
              <h2 className="text-lg font-bold text-foreground">Registrar nuevo ítem de stock</h2>
            </div>
            <div className="space-y-4">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4">
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1">Nombre del ítem</label>
                    <Input
                      value={newItem.name}
                      onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                      placeholder="Ej: Laptop Dell Latitude 5430"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1">Código interno</label>
                    <Input
                      value={newItem.internal_code}
                      onChange={(e) => setNewItem({ ...newItem, internal_code: e.target.value })}
                      placeholder="Ej: LT-001"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1">Categoría ID</label>
                    <Input
                      type="number"
                      className="font-mono tabular-nums"
                      value={newItem.category_id}
                      onChange={(e) => setNewItem({ ...newItem, category_id: e.target.value })}
                      placeholder="1"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1">Cantidad total</label>
                    <Input
                      type="number"
                      className="font-mono tabular-nums"
                      value={newItem.total_quantity}
                      onChange={(e) => setNewItem({ ...newItem, total_quantity: e.target.value })}
                      placeholder="0"
                      required
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <button
                    type="button"
                    onClick={() => setOpenCreate(false)}
                    className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-secondary text-secondary-foreground hover:bg-secondary/80 h-10 px-4 py-2"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
                  >
                    Guardar ítem
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface CreateInventoryForm {
  name: string;
  internal_code: string;
  category_id: string;
  total_quantity: string;
}
