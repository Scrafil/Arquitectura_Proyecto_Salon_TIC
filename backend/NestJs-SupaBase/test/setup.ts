import { config } from 'dotenv';

config({ quiet: true });

process.env.NODE_ENV = 'test';
const e2eDatabaseName = process.env.E2E_DB_NAME ?? 'tic_inventory_test';
if (!/^tic_inventory_test(?:_[a-z0-9_]+)?$/i.test(e2eDatabaseName)) {
  throw new Error(
    'E2E_DB_NAME must identify a dedicated tic_inventory_test database',
  );
}

process.env.DB_NAME = e2eDatabaseName;
process.env.DB_POOL_SIZE = '8';
process.env.DB_CONNECT_TIMEOUT_MS = '3000';
process.env.JWT_SECRET = 'test-only-secret-with-more-than-thirty-two-characters';
process.env.RABBITMQ_DISABLED = 'true';
