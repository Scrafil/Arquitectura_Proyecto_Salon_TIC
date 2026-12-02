import { PersonList } from '@/components/persons/PersonList';
import { Button } from '@/components/ui/button';
import { ClipboardCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export function PersonsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Prestatarios</h1>
          <p className="text-muted-foreground">Personas a quienes se les presta ítems tecnológicos.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to="/loans">
              <ClipboardCheck className="h-4 w-4" />
              Revisar préstamos
            </Link>
          </Button>
        </div>
      </div>
      <PersonList />
    </div>
  );
}
