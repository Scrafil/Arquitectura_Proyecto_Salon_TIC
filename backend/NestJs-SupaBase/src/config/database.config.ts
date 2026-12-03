import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { DataSourceOptions } from 'typeorm';
import { Category } from '../entities/category.entity.js';
import { Inventory } from '../entities/inventory.entity.js';
import { Loan } from '../entities/loan.entity.js';
import { Person } from '../entities/person.entity.js';
import { User } from '../entities/user.entity.js';
import { CreateInventorySchema20261130000000 } from '../migrations/20261130000000-CreateInventorySchema.js';
import { AddIdentityAndPendingLoans20261202000000 } from '../migrations/20261202000000-AddIdentityAndPendingLoans.js';
import { AddLoanQuantity20261203000000 } from '../migrations/20261203000000-AddLoanQuantity.js';

const databasePassword = process.env.DB_PASSWORD ?? '';
if (process.env.NODE_ENV === 'production' && !databasePassword) {
  throw new Error('DB_PASSWORD must be configured for the MySQL connection in production');
}

export const databaseOptions: DataSourceOptions = {
  type: 'mysql',
  host: process.env.DB_HOST ?? '127.0.0.1',
  port: Number.parseInt(process.env.DB_PORT ?? '3306', 10),
  username: process.env.DB_USER ?? 'root',
  password: databasePassword,
  database: process.env.DB_NAME ?? 'tic_inventory',
  charset: 'utf8mb4',
  connectTimeout: Number.parseInt(process.env.DB_CONNECT_TIMEOUT_MS ?? '5000', 10),
  extra: {
    connectionLimit: Number.parseInt(process.env.DB_POOL_SIZE ?? '64', 10),
  },
  entities: [Category, Inventory, Loan, Person, User],
  migrations: [
    CreateInventorySchema20261130000000,
    AddIdentityAndPendingLoans20261202000000,
    AddLoanQuantity20261203000000,
  ],
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
};

export const databaseConfig: TypeOrmModuleOptions = {
  ...databaseOptions,
  autoLoadEntities: true,
};
