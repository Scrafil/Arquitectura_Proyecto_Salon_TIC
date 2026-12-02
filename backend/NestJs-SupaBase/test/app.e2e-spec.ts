import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { hash } from 'bcrypt';
import { AppModule } from './../src/app.module.js';
import { User } from '../src/entities/user.entity.js';
import { UserRole } from '../src/common/enums/user-role.enum.js';
import { DocumentType } from '../src/common/enums/document-type.enum.js';

describe('Authentication and RBAC (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let adminToken: string;

  beforeEach(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    dataSource = app.get(DataSource);

    await dataSource.query('DELETE FROM loans');
    await dataSource.query('DELETE FROM inventory');
    await dataSource.query('DELETE FROM categories');
    await dataSource.query('DELETE FROM persons');
    await dataSource.query('DELETE FROM users');

    const adminHash = await hash('AdminPass123', 4);
    await dataSource.getRepository(User).save({
      name: 'Test Admin',
      email: 'admin@example.test',
      document_type: DocumentType.CITIZEN_ID,
      document_number: `ADM${Date.now()}`,
      password_hash: adminHash,
      role: UserRole.ADMIN,
    });

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@example.test', password: 'AdminPass123' })
      .expect(200);
    adminToken = login.body.access_token;
  });

  afterEach(async () => {
    await dataSource.query('DELETE FROM loans');
    await dataSource.query('DELETE FROM inventory');
    await dataSource.query('DELETE FROM categories');
    await dataSource.query('DELETE FROM persons');
    await dataSource.query('DELETE FROM users');
    await app.close();
  });

  it('requires authentication for private routes', async () => {
    await request(app.getHttpServer()).get('/inventory').expect(401);
    await request(app.getHttpServer()).get('/').expect(200);
  });

  it('registers a regular user and never returns credential data', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'person-a@example.test',
        document_type: DocumentType.CITIZEN_ID,
        document_number: '100200300',
        password: 'PersonA123',
        role: UserRole.ADMIN,
      })
      .expect(201);

    expect(response.body.user.role).toBe(UserRole.USER);
    expect(response.body.access_token).toBeTruthy();
    expect(response.body).not.toHaveProperty('password_hash');
    expect(response.body.user).not.toHaveProperty('password_hash');

    await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${response.body.access_token}`)
      .send({ name: 'Forbidden category' })
      .expect(403);
  });

  it('keeps loan requests private and requires admin approval before reducing stock', async () => {
    const userA = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'person-a@example.test',
        document_type: DocumentType.CITIZEN_ID,
        document_number: '100200300',
        password: 'PersonA123',
      })
      .expect(201);
    const userB = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'person-b@example.test',
        document_type: DocumentType.PASSPORT,
        document_number: 'P998877',
        password: 'PersonB123',
      })
      .expect(201);

    const category = await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Test category' })
      .expect(201);
    const item = await request(app.getHttpServer())
      .post('/inventory')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Test laptop',
        category_id: category.body.id,
        total_quantity: 1,
      })
      .expect(201);

    const requestA = await request(app.getHttpServer())
      .post('/loans')
      .set('Authorization', `Bearer ${userA.body.access_token}`)
      .send({ inventory_id: item.body.id, user_id: 9999 })
      .expect(201);
    const requestB = await request(app.getHttpServer())
      .post('/loans')
      .set('Authorization', `Bearer ${userB.body.access_token}`)
      .send({ inventory_id: item.body.id })
      .expect(201);

    expect(requestA.body.status).toBe('pending');
    expect(requestA.body.checkout_at).toBeNull();
    expect(
      (
        await request(app.getHttpServer())
          .get('/inventory/available')
          .set('Authorization', `Bearer ${adminToken}`)
      ).body[0].available_quantity,
    ).toBe(1);

    const userALoans = await request(app.getHttpServer())
      .get('/loans/me')
      .set('Authorization', `Bearer ${userA.body.access_token}`)
      .expect(200);
    expect(userALoans.body.map((loan: { id: number }) => loan.id)).toEqual([
      requestA.body.id,
    ]);

    await request(app.getHttpServer())
      .get('/loans')
      .set('Authorization', `Bearer ${userA.body.access_token}`)
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/loans/${requestA.body.id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .patch(`/loans/${requestB.body.id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(409);

    const users = await request(app.getHttpServer())
      .get('/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(JSON.stringify(users.body)).not.toContain('password_hash');

    await request(app.getHttpServer())
      .patch(`/users/${userA.body.user.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: UserRole.ADMIN })
      .expect(200);
    await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${userA.body.access_token}`)
      .send({ name: 'Role promoted' })
      .expect(201);
    await request(app.getHttpServer())
      .patch(`/users/${userA.body.user.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: UserRole.USER })
      .expect(200);
    await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${userA.body.access_token}`)
      .send({ name: 'Role revoked' })
      .expect(403);
  });
});
