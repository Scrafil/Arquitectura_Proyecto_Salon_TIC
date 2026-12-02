import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { COLOMBIAN_DOCUMENT_TYPES, DocumentType } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error && 'message' in error) {
    const message = (error as { message: string | string[] }).message;
    return Array.isArray(message) ? message.join(', ') : message;
  }
  return 'No fue posible crear la cuenta. Intente nuevamente.';
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [documentType, setDocumentType] = useState<DocumentType>('CC');
  const [documentNumber, setDocumentNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await authApi.register({
        email,
        document_type: documentType,
        document_number: documentNumber,
        password,
      });
      login(response.data.access_token, response.data.user);
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background/50 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <CardTitle>Crear cuenta</CardTitle>
          <CardDescription>
            Regístrese con su correo y documento de identidad.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <p role="alert" className="mb-4 rounded-md bg-destructive/20 p-3 text-sm text-destructive">
              {error}
            </p>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-2 text-xs font-medium text-muted-foreground">
              Correo electrónico
              <Input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label className="block space-y-2 text-xs font-medium text-muted-foreground">
              Tipo de documento
              <select
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                value={documentType}
                onChange={(event) => setDocumentType(event.target.value as DocumentType)}
              >
                {COLOMBIAN_DOCUMENT_TYPES.map((document) => (
                  <option key={document.value} value={document.value}>
                    {document.label} ({document.value})
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-2 text-xs font-medium text-muted-foreground">
              Número de documento
              <Input
                value={documentNumber}
                onChange={(event) => setDocumentNumber(event.target.value)}
                autoComplete="off"
                required
                maxLength={50}
              />
            </label>
            <label className="block space-y-2 text-xs font-medium text-muted-foreground">
              Contraseña (8+ caracteres, letras y números)
              <Input
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                pattern="(?=.*[A-Za-z])(?=.*[0-9])[A-Za-z0-9]{8,}"
                title="Use al menos 8 caracteres alfanuméricos, con letras y números."
                required
              />
            </label>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Creando cuenta...' : 'Registrarme'}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="justify-center text-sm text-muted-foreground">
          ¿Ya tiene cuenta?{' '}
          <Link className="ml-1 text-primary underline" to="/login">
            Iniciar sesión
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
