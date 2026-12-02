import {
  ExecutionContext,
  Injectable,
  CanActivate,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { AuthenticatedUser } from '../../common/types/authenticated-user.js';

/**
 * Guard que protege rutas usando la estrategia JWT.
 * Requiere que el cliente envíe el token en el header Authorization: Bearer <token>
 *
 * Respeta el decorador @Public() para permitir rutas sin autenticación (login, register).
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') implements CanActivate {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>('isPublic', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }
    return (await super.canActivate(context)) as boolean;
  }
}

/**
 * Obtiene el usuario del request (inyectado por JwtStrategy.validate)
 */
export const getRequestUser = (req: { user?: AuthenticatedUser }): AuthenticatedUser | null => {
  return req?.user ?? null;
};
