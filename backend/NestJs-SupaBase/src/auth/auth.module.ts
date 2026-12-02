/* Define el módulo de autenticación, que incluye el controlador
 y servicio de autenticación, así como la estrategia JWT para proteger las rutas */
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtStrategy } from './jwt.strategy.js';
import { UserModule } from '../modules/user.module.js';
import { getJwtSecret } from './auth.config.js';
import { BootstrapAdminService } from './bootstrap-admin.service.js';

/* Modulo de autenticación que configura Passport y JWT,
 y proporciona el controlador y servicio de autenticación */
@Module({
  imports: [
    UserModule, // Proporciona UserRepository para autenticación contra MySQL
    PassportModule,
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: getJwtSecret(),
        signOptions: { expiresIn: '1h' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, BootstrapAdminService],
  exports: [AuthService],
})
export class AuthModule {}
