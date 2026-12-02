// Archivo principal del módulo de la aplicación
import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { databaseConfig } from './config/database.config.js';
import { UserModule } from './modules/user.module.js';
import { PersonModule } from './modules/person.module.js';
import { CategoryModule } from './modules/category.module.js';
import { InventoryModule } from './modules/inventory.module.js';
import { LoanModule } from './modules/loan.module.js';
import { RabbitMQModule } from './rabbitmq/rabbitmq.module.js';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard.js';
import { RolesGuard } from './auth/guards/roles.guard.js';

/* Define el módulo principal de la aplicación, que importa los módulos
 de autenticación, inventario, personas, categorías, préstamos y usuarios,
 junto con la configuración de la base de datos SQL (TypeORM + MySQL) */
@Module({
  imports: [
    TypeOrmModule.forRoot(databaseConfig),
    AuthModule,
    UserModule,
    PersonModule,
    CategoryModule,
    InventoryModule,
    LoanModule,
    RabbitMQModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Guards globales: se aplican a todas las rutas de todos los módulos.
    // Las rutas marcadas con @Public() quedan exentas (login, register).
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
