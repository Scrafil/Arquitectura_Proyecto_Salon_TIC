import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateInventorySchema20261130000000
  implements MigrationInterface
{
  name = 'CreateInventorySchema20261130000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id int NOT NULL AUTO_INCREMENT,
        name varchar(100) NOT NULL,
        description text DEFAULT NULL,
        created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY IDX_8b0be371d28245da6e4f4b6187 (name)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS users (
        id int NOT NULL AUTO_INCREMENT,
        name varchar(100) NOT NULL,
        email varchar(150) NOT NULL,
        document_type varchar(8) NOT NULL DEFAULT 'CC',
        document_number varchar(50) DEFAULT NULL,
        password_hash varchar(255) NOT NULL,
        role varchar(50) NOT NULL DEFAULT 'user',
        created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY IDX_97672ac88f789774dd47f7c8be (email),
        UNIQUE KEY UQ_users_document_identity (document_type, document_number)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS persons (
        id int NOT NULL AUTO_INCREMENT,
        full_name varchar(150) NOT NULL,
        document_type varchar(8) NOT NULL DEFAULT 'CC',
        document_number varchar(50) NOT NULL,
        phone varchar(50) DEFAULT NULL,
        email varchar(150) DEFAULT NULL,
        created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY UQ_persons_document_identity (document_type, document_number)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS inventory (
        id int NOT NULL AUTO_INCREMENT,
        name varchar(150) NOT NULL,
        internal_code varchar(100) DEFAULT NULL,
        category_id int NOT NULL,
        total_quantity int NOT NULL DEFAULT 0,
        available_quantity int NOT NULL DEFAULT 0,
        registered_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        status varchar(50) NOT NULL DEFAULT 'active',
        created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        categoryId int DEFAULT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY IDX_1b3125d8189f97c1e1164eca4e (internal_code),
        KEY FK_4156c96b439e425420e79a78edb (categoryId),
        CONSTRAINT FK_4156c96b439e425420e79a78edb
          FOREIGN KEY (categoryId) REFERENCES categories (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS loans (
        id int NOT NULL AUTO_INCREMENT,
        person_id int NOT NULL,
        inventory_id int NOT NULL,
        user_id int NOT NULL,
        checkout_at datetime DEFAULT NULL,
        expected_return_at datetime DEFAULT NULL,
        returned_at datetime DEFAULT NULL,
        status varchar(50) NOT NULL DEFAULT 'active',
        created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
        personId int DEFAULT NULL,
        inventoryId int DEFAULT NULL,
        userId int DEFAULT NULL,
        PRIMARY KEY (id),
        KEY FK_e8ae2018fce443add2a9a98d677 (personId),
        KEY FK_3b367131a9f403a4adb560bc583 (inventoryId),
        KEY FK_4c2ab4e556520045a2285916d45 (userId),
        CONSTRAINT FK_e8ae2018fce443add2a9a98d677
          FOREIGN KEY (personId) REFERENCES persons (id),
        CONSTRAINT FK_3b367131a9f403a4adb560bc583
          FOREIGN KEY (inventoryId) REFERENCES inventory (id),
        CONSTRAINT FK_4c2ab4e556520045a2285916d45
          FOREIGN KEY (userId) REFERENCES users (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  async down(): Promise<void> {
    throw new Error(
      'The baseline migration is non-reversible because it may adopt existing tables; back up and remove data deliberately.',
    );
  }
}
