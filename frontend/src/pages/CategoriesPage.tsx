import { CategoryList } from '@/components/categories/CategoryList';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Plus, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export function CategoriesPage() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  // Solo administrador puede gestionar categorías
  if (!isAdmin) {
    navigate('/dashboard', { replace: true });
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Categorías</h1>
          <p className="text-muted-foreground">Clasificación de los ítems de inventario tecnológico.</p>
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
          <Button asChild>
            <a href="#">
              <Plus className="h-4 w-4" />
              Nueva categoría
            </a>
          </Button>
        </div>
      </div>
      <CategoryList />
    </div>
  );
}
