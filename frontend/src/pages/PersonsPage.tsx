import { PersonList } from '@/components/persons/PersonList';
import { Button } from '@/components/ui/button';
import { ClipboardCheck, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

export function PersonsPage() {
  const { isAdmin } = useAuth();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Prestatarios</h1>
          <p className="text-muted-foreground">Personas a quienes se les presta ítems tecnológicos.</p>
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
                <ClipboardCheck className="h-4 w-4" />
                Nueva persona
              </a>
            </Button>
          )}
          <Link to="/loans">
            <Button variant="outline" asChild>
              <a className="flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4" />
                Revisar préstamos
              </a>
            </Button>
          </Link>
        </div>
      </div>
      <PersonList isAdmin={isAdmin} />
    </div>
  );
}
