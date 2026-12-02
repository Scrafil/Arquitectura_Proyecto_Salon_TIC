import 'reflect-metadata';
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { databaseOptions } from './config/database.config.js';

async function runMigrations() {
  const dataSource = new DataSource(databaseOptions);
  try {
    await dataSource.initialize();
    const migrations = await dataSource.runMigrations();
    console.log(`Migraciones aplicadas: ${migrations.length}`);
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

runMigrations().catch((error: unknown) => {
  console.error('No se pudieron aplicar las migraciones:', error);
  process.exitCode = 1;
});
