import 'reflect-metadata';

/**
 * Script de seed para MySQL. Crea datos iniciales y opcionalmente un administrador de bootstrap.
 *
 * Ejecutar:
 *   npx tsx src/seed-mysql.ts
 *
 * Requiere que MySQL esté corriendo (XAMPP, puerto 3306) y la base de datos `tic_inventory` creada.
 */
import 'dotenv/config';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { databaseConfig } from './config/database.config.js';
import { User } from './entities/user.entity.js';
import { Category } from './entities/category.entity.js';
import { Person } from './entities/person.entity.js';
import { Inventory } from './entities/inventory.entity.js';
import { DocumentType } from './common/enums/document-type.enum.js';

async function seed() {
  const dataSource = new DataSource({
    ...databaseConfig,
    entities: [User, Category, Person, Inventory],
    synchronize: true,
  } as any);

  await dataSource.initialize();
  console.log('Conectado a MySQL');

  const userRepo = dataSource.getRepository(User);
  const categoryRepo = dataSource.getRepository(Category);
  const personRepo = dataSource.getRepository(Person);
  const inventoryRepo = dataSource.getRepository(Inventory);

  // 1. Categorías
  const categorias = [
    { name: 'Computo', description: 'Laptops, desktop y accesorios de cómputo' },
    { name: 'Audio', description: 'Micrófonos, parlantes, audífonos' },
    { name: 'Redes', description: 'Routers, switches, cables de red' },
    { name: 'Proyección', description: 'Proyectores, pantallas, cables HDMI' },
    { name: 'Accesorios', description: 'Cables, adaptadores, cargadores' },
  ];
  for (const c of categorias) {
    const existing = await categoryRepo.findOne({ where: { name: c.name } });
    if (!existing) {
      await categoryRepo.save(categoryRepo.create(c));
    }
  }
  console.log('Categorías creadas');

  // 2. Administrador inicial: se crea solo con credenciales explícitas del entorno.
  const adminEmail = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  const adminDocument = process.env.BOOTSTRAP_ADMIN_DOCUMENT_NUMBER;
  const bootstrapRequested = Boolean(adminEmail || adminPassword || adminDocument);
  if (bootstrapRequested && (!adminEmail || !adminPassword || !adminDocument)) {
    throw new Error('Set BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_PASSWORD and BOOTSTRAP_ADMIN_DOCUMENT_NUMBER together');
  }
  const adminDocumentType = process.env.BOOTSTRAP_ADMIN_DOCUMENT_TYPE ?? DocumentType.CITIZEN_ID;
  if (!Object.values(DocumentType).includes(adminDocumentType as DocumentType)) {
    throw new Error('BOOTSTRAP_ADMIN_DOCUMENT_TYPE is not supported');
  }
  const existingAdmin = adminEmail
    ? await userRepo.findOne({ where: { email: adminEmail } })
    : null;
  if (adminEmail && adminPassword && adminDocument && !existingAdmin) {
    if (!/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/.test(adminPassword)) {
      throw new Error('BOOTSTRAP_ADMIN_PASSWORD must be alphanumeric and at least 8 characters');
    }
    const hash = await bcrypt.hash(adminPassword, 10);
    await userRepo.save(
      userRepo.create({
        name: adminEmail.split('@')[0],
        email: adminEmail,
        document_type: adminDocumentType as DocumentType,
        document_number: adminDocument,
        password_hash: hash,
        role: 'admin',
      }),
    );
    console.log('Administrador inicial provisionado');
  } else {
    console.log(existingAdmin ? 'El administrador inicial ya existe' : 'Bootstrap admin no configurado; no se creó cuenta admin');
  }

  // 4. Personas prestatarias
  const personas = [
    { full_name: 'Juan Pérez García', document_number: '12345678', phone: '3001112233', email: 'juan@estudiante.edu' },
    { full_name: 'María López Rodríguez', document_number: '87654321', phone: '3004445566', email: 'maria@estudiante.edu' },
    { full_name: 'Carlos Ruiz Mendoza', document_number: '11223344', phone: '3007778899', email: 'carlos@profesor.edu' },
  ];
  for (const p of personas) {
    const existing = await personRepo.findOne({ where: { document_number: p.document_number } });
    if (!existing) {
      await personRepo.save(personRepo.create(p));
    }
  }
  console.log('Personas creadas');

  // 5. Ítems de inventario
  const computo = await categoryRepo.findOne({ where: { name: 'Computo' } });
  const audio = await categoryRepo.findOne({ where: { name: 'Audio' } });
  const redes = await categoryRepo.findOne({ where: { name: 'Redes' } });
  const proyeccion = await categoryRepo.findOne({ where: { name: 'Proyección' } });

  const items = [
    { name: 'Laptop Dell Latitude 5430', internal_code: 'LT-001', category_id: computo?.id, total_quantity: 10 },
    { name: 'Laptop HP ProBook 450', internal_code: 'LT-002', category_id: computo?.id, total_quantity: 8 },
    { name: 'Proyector Epson X51', internal_code: 'PJ-001', category_id: proyeccion?.id, total_quantity: 5 },
    { name: 'Micrófono inalámbrico Shure', internal_code: 'MIC-001', category_id: audio?.id, total_quantity: 4 },
    { name: 'Cable HDMI 3m', internal_code: 'CAB-001', category_id: redes?.id, total_quantity: 20 },
    { name: 'Router TP-Link Archer C6', internal_code: 'RT-001', category_id: redes?.id, total_quantity: 3 },
  ];
  for (const it of items) {
    const existing = await inventoryRepo.findOne({ where: { internal_code: it.internal_code } });
    if (!existing) {
      await inventoryRepo.save(
        inventoryRepo.create({
          name: it.name,
          internal_code: it.internal_code,
          category_id: it.category_id!,
          total_quantity: it.total_quantity,
          available_quantity: it.total_quantity,
          status: 'active',
        }),
      );
    }
  }
  console.log('Ítems de inventario creados');

  await dataSource.destroy();
  console.log('Seed MySQL completado exitosamente');
}

seed().catch((error) => {
  console.error('Error en seed MySQL:', error);
  process.exit(1);
});
