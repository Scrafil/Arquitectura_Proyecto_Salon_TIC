import { useState, useEffect } from 'react';
import { useInventory } from '@/hooks/useInventory';
import { useCategories } from '@/hooks/useCategories';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { SkeletonText } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { Plus, Search, X, RefreshCcw, Edit2, PackagePlus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { InventoryItem } from '@/types';

export function InventoryList() {
  const { isAdmin } = useAuth();
  const {
    data: items,
    loading,
    error,
    load,
    loadAvailable,
    create,
    update,
    remove,
  } = useInventory();
  const {
    data: categories,
    loading: categoriesLoading,
    error: categoriesError,
    load: loadCategories,
  } = useCategories();
  const [showAvailableOnly, setShowAvailableOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [newItem, setNewItem] = useState<CreateInventoryForm>({
    name: '',
    internal_code: '',
    category_id: '',
    total_quantity: '',
  });
  const [openCreate, setOpenCreate] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editItem, setEditItem] = useState<EditInventoryForm>({
    name: '',
    internal_code: '',
    category_id: '',
    total_quantity: '',
  });

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (openCreate) {
      loadCategories();
    }
  }, [openCreate, loadCategories]);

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

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId === null) return;
    try {
      await update(editingId, {
        name: editItem.name,
        internal_code: editItem.internal_code || undefined,
        category_id: parseInt(editItem.category_id, 10),
        total_quantity: parseInt(editItem.total_quantity, 10),
      });
      setEditingId(null);
      load();
    } catch (err: any) {
      // Error ya está en el estado del hook
    }
  };

  const openEdit = (item: InventoryItem) => {
    setEditingId(item.id);
    setEditItem({
      name: item.name,
      internal_code: item.internal_code ?? '',
      category_id: item.category_id.toString(),
      total_quantity: item.total_quantity.toString(),
    });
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
                {isAdmin && (
                  <th className="text-right pb-3 font-medium text-muted-foreground uppercase tracking-wider pr-4">Acciones</th>
                )}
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
                          onClick={() => openEdit(item)}
                          aria-label={`Editar ${item.name}`}
                          className="inline-flex h-9 items-center justify-center rounded-md px-3 text-primary hover:bg-primary/10"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-background/80 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-start gap-4 border-b border-border bg-muted/30 px-6 py-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <PackagePlus className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold text-foreground">Registrar nuevo ítem</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Completa los datos para agregar un artículo al inventario.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpenCreate(false)}
                aria-label="Cerrar formulario"
                className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6">
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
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
                  <div className="sm:col-span-2">
                    <label htmlFor="new-item-category" className="block text-xs font-medium text-muted-foreground mb-1">
                      Categoría
                    </label>
                    <select
                      id="new-item-category"
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      value={newItem.category_id}
                      onChange={(e) => setNewItem({ ...newItem, category_id: e.target.value })}
                      disabled={categoriesLoading || categories.length === 0}
                      required
                    >
                      <option value="">
                        {categoriesLoading ? 'Cargando categorías...' : 'Selecciona una categoría'}
                      </option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name} (ID: {category.id})
                        </option>
                      ))}
                    </select>
                    {categoriesError && (
                      <p className="mt-1.5 text-xs text-destructive">
                        No se pudieron cargar las categorías:{' '}
                        {Array.isArray(categoriesError.message)
                          ? categoriesError.message.join(', ')
                          : categoriesError.message}
                      </p>
                    )}
                    {!categoriesLoading && !categoriesError && categories.length === 0 && (
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        No hay categorías registradas. Crea una categoría antes de registrar un ítem.
                      </p>
                    )}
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
                <div className="flex justify-end gap-2 border-t border-border pt-5">
                  <button
                    type="button"
                    onClick={() => setOpenCreate(false)}
                    className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={categoriesLoading || categories.length === 0 || Boolean(categoriesError)}
                    className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
                  >
                    Guardar ítem
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {editingId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 backdrop-blur-sm">
          <div className="rounded-xl border border-input bg-card shadow-lg p-6 w-full max-w-md">
            <div className="pb-3">
              <h2 className="text-lg font-bold text-foreground">Editar ítem de inventario</h2>
            </div>
            <div className="space-y-4">
              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div className="grid gap-4">
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1">Nombre del ítem</label>
                    <Input
                      value={editItem.name}
                      onChange={(e) => setEditItem({ ...editItem, name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1">Código interno</label>
                    <Input
                      value={editItem.internal_code}
                      onChange={(e) => setEditItem({ ...editItem, internal_code: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1">Categoría ID</label>
                    <Input
                      type="number"
                      className="font-mono tabular-nums"
                      value={editItem.category_id}
                      onChange={(e) => setEditItem({ ...editItem, category_id: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1">Cantidad total</label>
                    <Input
                      type="number"
                      className="font-mono tabular-nums"
                      value={editItem.total_quantity}
                      onChange={(e) => setEditItem({ ...editItem, total_quantity: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-secondary text-secondary-foreground hover:bg-secondary/80 h-10 px-4 py-2"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
                  >
                    Guardar cambios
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

interface EditInventoryForm {
  name: string;
  internal_code: string;
  category_id: string;
  total_quantity: string;
}
