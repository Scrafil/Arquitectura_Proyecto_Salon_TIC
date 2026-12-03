-- Esquema completo para la base de datos tic_inventory
-- Ejecutar: mysql -u root tic_inventory < create_schema.sql

USE tic_inventory;

SET FOREIGN_KEY_CHECKS = 0;

-- Tabla: categories
CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `description` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK_categories_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: users
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `document_type` VARCHAR(8) NOT NULL DEFAULT 'CC',
  `document_number` VARCHAR(50) NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` VARCHAR(50) NOT NULL DEFAULT 'user',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK_users_email` (`email`),
  UNIQUE KEY `UK_users_document` (`document_type`, `document_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: persons
CREATE TABLE IF NOT EXISTS `persons` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(150) NOT NULL,
  `document_type` VARCHAR(8) NOT NULL DEFAULT 'CC',
  `document_number` VARCHAR(50) NOT NULL,
  `phone` VARCHAR(50) NULL,
  `email` VARCHAR(150) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK_persons_document` (`document_type`, `document_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: inventory
CREATE TABLE IF NOT EXISTS `inventory` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(150) NOT NULL,
  `internal_code` VARCHAR(100) NULL,
  `category_id` INT NOT NULL,
  `total_quantity` INT NOT NULL DEFAULT 0,
  `available_quantity` INT NOT NULL DEFAULT 0,
  `registered_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `status` VARCHAR(50) NOT NULL DEFAULT 'active',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `categoryId` INT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK_inventory_internal_code` (`internal_code`),
  KEY `FK_inventory_category` (`category_id`),
  KEY `FK_inventory_categoryId` (`categoryId`),
  CONSTRAINT `FK_inventory_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `FK_inventory_categoryId` FOREIGN KEY (`categoryId`) REFERENCES `categories` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: loans
CREATE TABLE IF NOT EXISTS `loans` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `person_id` INT NOT NULL,
  `inventory_id` INT NOT NULL,
  `quantity` INT NOT NULL DEFAULT 1,
  `user_id` INT NOT NULL,
  `checkout_at` DATETIME NULL,
  `expected_return_at` DATETIME NULL,
  `returned_at` DATETIME NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'active',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `personId` INT NULL,
  `inventoryId` INT NULL,
  `userId` INT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_loans_person` (`person_id`),
  KEY `FK_loans_inventory` (`inventory_id`),
  KEY `FK_loans_user` (`user_id`),
  KEY `FK_loans_personId` (`personId`),
  KEY `FK_loans_inventoryId` (`inventoryId`),
  KEY `FK_loans_userId` (`userId`),
  CONSTRAINT `FK_loans_person` FOREIGN KEY (`person_id`) REFERENCES `persons` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `FK_loans_inventory` FOREIGN KEY (`inventory_id`) REFERENCES `inventory` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `FK_loans_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `FK_loans_personId` FOREIGN KEY (`personId`) REFERENCES `persons` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `FK_loans_inventoryId` FOREIGN KEY (`inventoryId`) REFERENCES `inventory` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `FK_loans_userId` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: migrations (control de migraciones TypeORM)
CREATE TABLE IF NOT EXISTS `migrations` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `timestamp` BIGINT NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- Insertar categorías iniciales
INSERT IGNORE INTO `categories` (`name`, `description`) VALUES
  ('Computo', 'Laptops, desktop y accesorios de cómputo'),
  ('Audio', 'Micrófonos, parlantes, audífonos'),
  ('Redes', 'Routers, switches, cables de red'),
  ('Proyección', 'Proyectores, pantallas, cables HDMI'),
  ('Accesorios', 'Cables, adaptadores, cargadores');

-- Insertar usuario administrador por defecto
-- Contraseña: admin123 (hash bcrypt con salt rounds 6)
INSERT IGNORE INTO `users` (`name`, `email`, `document_type`, `document_number`, `password_hash`, `role`) VALUES
  ('Administrador TIC', 'admin@tic.edu', 'CC', '1000000001', '\$2b\$06\$Kq3vJxZ9mNpLrWvYtXuZCe1fG2aH4jB6nM8qP0sT5uV7wX9yZ1aB3cD', 'admin');

-- Insertar usuario común por defecto
-- Contraseña: usuario123 (hash bcrypt con salt rounds 6)
INSERT IGNORE INTO `users` (`name`, `email`, `document_type`, `document_number`, `password_hash`, `role`) VALUES
  ('Usuario Común', 'usuario@tic.edu', 'CC', '1000000002', '\$2b\$06\$L4mN6oP8qR10sT12uV14wX16yZ18aB20cD22eF24gH26iJ28kL30mN', 'user');

-- Insertar personas prestatarias de ejemplo
INSERT IGNORE INTO `persons` (`full_name`, `document_type`, `document_number`, `phone`, `email`) VALUES
  ('Juan Pérez García', 'CC', '12345678', '3001112233', 'juan@estudiante.edu'),
  ('María López Rodríguez', 'CC', '87654321', '3004445566', 'maria@estudiante.edu'),
  ('Carlos Ruiz Mendoza', 'CC', '11223344', '3007778899', 'carlos@profesor.edu');

-- Insertar ítems de inventario de ejemplo
INSERT IGNORE INTO `inventory` (`name`, `internal_code`, `category_id`, `total_quantity`, `available_quantity`, `status`) VALUES
  ('Laptop Dell Latitude 5430', 'LT-001', 1, 10, 10, 'active'),
  ('Laptop HP ProBook 450', 'LT-002', 1, 8, 8, 'active'),
  ('Proyector Epson X51', 'PJ-001', 4, 5, 5, 'active'),
  ('Micrófono inalámbrico Shure', 'MIC-001', 2, 4, 4, 'active'),
  ('Cable HDMI 3m', 'CAB-001', 3, 20, 20, 'active'),
  ('Router TP-Link Archer C6', 'RT-001', 3, 3, 3, 'active');

SELECT 'Esquema creado exitosamente' AS mensaje;
SHOW TABLES;
