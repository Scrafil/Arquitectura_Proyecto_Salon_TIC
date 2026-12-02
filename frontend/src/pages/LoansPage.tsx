import { LoanList } from '@/components/loans/LoanList';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Plus, ArrowLeft } from 'lucide-react';

export function LoansPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Préstamos</h1>
          <p className="text-muted-foreground">Registro de salida de ítems, devoluciones y historial.</p>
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
              Nuevo préstamo
            </a>
          </Button>
        </div>
      </div>
      <LoanList />
    </div>
  );
}
