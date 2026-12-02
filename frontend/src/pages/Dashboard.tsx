import { Link } from 'react-router-dom';
import { useInventory } from '@/hooks/useInventory';
import { useLoans } from '@/hooks/useLoans';
import { usePersons } from '@/hooks/usePersons';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { SkeletonText } from '@/components/ui/skeleton';
import {
  Box,
  AlertCircle,
  Clock,
  AlertTriangle,
  User,
  TrendingUp,
  Package,
  UserPlus,
  Layers,
  RefreshCcw,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function Dashboard() {
  const { data: items, loading: loadingItems, error: errorItems } = useInventory();
  const { data: loans, loading: loadingLoans, error: errorLoans } = useLoans();
  const { data: persons, loading: loadingPersons, error: errorPersons } = usePersons();

  const totalItems = items?.length ?? 0;
  const availableItems = items?.filter((i) => i.available_quantity > 0).length ?? 0;
  const unavailableItems = totalItems - availableItems;
  const activeLoans = loans?.filter((l) => l.status === 'active').length ?? 0;
  const returnedLoans = loans?.filter((l) => l.status === 'returned').length ?? 0;
  const overdueLoans = loans?.filter((l) => l.status === 'overdue').length ?? 0;
  const totalPersons = persons?.length ?? 0;

  const loading = loadingItems || loadingLoans || loadingPersons;
  const error = errorItems || errorLoans || errorPersons;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4">
          <SkeletonText className="w-1/2" />
          <SkeletonText className="w-3/4" />
        </div>
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <SkeletonText className="w-full" />
                <SkeletonText className="w-2/3 mt-2" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="h-8 w-8 text-destructive" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">Error cargando el resumen</h2>
        <p className="text-muted-foreground mt-2 max-w-xs">{error.message}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Panel de control</h1>
          <p className="text-muted-foreground">Estado actual del inventario de stock tecnológico y préstamos.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/inventory">
            <Button variant="outline" asChild>
              <a className="flex items-center gap-2">
                <Box className="h-4 w-4" />
                Ver inventario
              </a>
            </Button>
          </Link>
          <Link to="/loans">
            <Button asChild>
              <a className="flex items-center gap-2">
                <RefreshCcw className="h-4 w-4" />
                Préstamos
              </a>
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Ítems registrados</CardTitle>
            <CardDescription>Total en inventario</CardDescription>
          </CardHeader>
          <CardFooter>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold text-foreground tabular-nums">{totalItems}</span>
              <Box className="h-4 w-5 text-muted-foreground shrink-0" />
            </div>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Disponibles</CardTitle>
            <CardDescription>Listos para préstamo</CardDescription>
          </CardHeader>
          <CardFooter>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold text-success tabular-nums">{availableItems}</span>
              <TrendingUp className="h-4 w-5 text-success shrink-0" />
            </div>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Sin stock</CardTitle>
            <CardDescription>Sin disponibilidad</CardDescription>
          </CardHeader>
          <CardFooter>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold text-destructive tabular-nums">{unavailableItems}</span>
              <AlertCircle className="h-4 w-5 text-destructive shrink-0" />
            </div>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Préstamos activos</CardTitle>
            <CardDescription>Ítems prestados</CardDescription>
          </CardHeader>
          <CardFooter>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold text-primary tabular-nums">{activeLoans}</span>
              <Clock className="h-4 w-5 text-primary shrink-0" />
            </div>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Retrasados</CardTitle>
            <CardDescription>Sin devolver a tiempo</CardDescription>
          </CardHeader>
          <CardFooter>
            <div className="flex items-center justify-between">
              <span className={`text-2xl font-bold ${overdueLoans > 0 ? 'text-destructive' : 'text-success'} tabular-nums`}>
                {overdueLoans}
              </span>
              <AlertTriangle className={cn('h-4 w-5 shrink-0', overdueLoans > 0 ? 'text-destructive' : 'text-success')} />
            </div>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Prestatarios</CardTitle>
            <CardDescription>Personas registradas</CardDescription>
          </CardHeader>
          <CardFooter>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold text-foreground tabular-nums">{totalPersons}</span>
              <User className="h-4 w-5 text-muted-foreground shrink-0" />
            </div>
          </CardFooter>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Acciones rápidas</CardTitle>
            <CardDescription>Accesos directos a las funciones principales.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Link to="/inventory">
                <Button variant="outline" className="w-full justify-start gap-2">
                  <Package className="h-4 w-4" />
                  Gestionar inventario
                </Button>
              </Link>
              <Link to="/loans">
                <Button variant="outline" className="w-full justify-start gap-2">
                  <RefreshCcw className="h-4 w-4" />
                  Registrar préstamo / devolución
                </Button>
              </Link>
              <Link to="/persons">
                <Button variant="outline" className="w-full justify-start gap-2">
                  <UserPlus className="h-4 w-4" />
                  Gestionar prestatarios
                </Button>
              </Link>
              <Link to="/categories">
                <Button variant="outline" className="w-full justify-start gap-2">
                  <Layers className="h-4 w-4" />
                  Gestionar categorías
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Estado de préstamos</CardTitle>
            <CardDescription>Distribución actual de préstamos.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Activos</span>
                <Badge variant="default">{activeLoans}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Devueltos</span>
                <Badge variant="secondary">{returnedLoans}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Retrasados</span>
                <Badge variant={overdueLoans > 0 ? 'destructive' : 'success'}>
                  {overdueLoans}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
