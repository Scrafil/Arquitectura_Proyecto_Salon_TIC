import { Link } from 'react-router-dom';
import { useInventory } from '@/hooks/useInventory';
import { useLoans } from '@/hooks/useLoans';
import { usePersons } from '@/hooks/usePersons';
import { useAuth } from '@/contexts/AuthContext';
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
  const { isAdmin } = useAuth();
  const { data: items, loading: loadingItems } = useInventory();
  const { data: loans, loading: loadingLoans } = useLoans();
  const { data: persons, loading: loadingPersons } = usePersons();

  // Cada hook es independiente; si uno falla (p. ej. user sin acceso a /persons),
  // no debe bloquear el renderizado de las demás tarjetas.
  const totalUnits = items?.reduce((total, item) => total + item.total_quantity, 0) ?? 0;
  const availableUnits = items?.reduce((total, item) => total + item.available_quantity, 0) ?? 0;
  const unavailableItems = items?.filter((item) => item.available_quantity <= 0).length ?? 0;
  const activeLoans = loans
    ?.filter((loan) => loan.status === 'active')
    .reduce((total, loan) => total + loan.quantity, 0) ?? 0;
  const returnedLoans = loans
    ?.filter((loan) => loan.status === 'returned')
    .reduce((total, loan) => total + loan.quantity, 0) ?? 0;
  const overdueLoans = loans
    ?.filter((loan) => loan.status === 'overdue')
    .reduce((total, loan) => total + loan.quantity, 0) ?? 0;
  const totalPersons = persons?.length ?? 0;

  const loading = loadingItems || loadingLoans || loadingPersons;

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Panel de control</h1>
          <p className="text-muted-foreground">Estado actual del inventario de stock tecnológico y préstamos.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to="/inventory">
              <div className="flex items-center gap-2">
                <Box className="h-4 w-4" />
                Ver inventario
              </div>
            </Link>
          </Button>
          <Button asChild>
            <Link to="/loans">
              <div className="flex items-center gap-2">
                <RefreshCcw className="h-4 w-4" />
                Préstamos
              </div>
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Unidades inventariadas</CardTitle>
            <CardDescription>Stock total registrado</CardDescription>
          </CardHeader>
          <CardFooter>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold text-foreground tabular-nums">{totalUnits}</span>
              <Box className="h-4 w-5 text-muted-foreground shrink-0" />
            </div>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Unidades disponibles</CardTitle>
            <CardDescription>Stock listo para préstamo</CardDescription>
          </CardHeader>
          <CardFooter>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold text-success tabular-nums">{availableUnits}</span>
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
            <CardDescription>Unidades prestadas</CardDescription>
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

        {isAdmin && (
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
        )}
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
              {isAdmin && (
                <>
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
                </>
              )}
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
                <span className="text-sm text-muted-foreground">Unidades activas</span>
                <Badge variant="default">{activeLoans}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Unidades devueltas</span>
                <Badge variant="secondary">{returnedLoans}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Unidades retrasadas</span>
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
