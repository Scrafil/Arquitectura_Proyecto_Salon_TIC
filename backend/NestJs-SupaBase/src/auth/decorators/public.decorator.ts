import { SetMetadata } from '@nestjs/common';

/**
 * Decorador para marcar una ruta como pública (no requiere autenticación).
 * Se usa en las rutas de login y register.
 */
export const Public = () => SetMetadata('isPublic', true);
