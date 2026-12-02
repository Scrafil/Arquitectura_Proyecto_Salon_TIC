import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { hash } from 'bcrypt';
import { AuthService } from './auth.service.js';
import { DocumentType } from '../common/enums/document-type.enum.js';
import { UserRole } from '../common/enums/user-role.enum.js';

describe('AuthService', () => {
  let service: AuthService;
  let adminPasswordHash: string;
  const registeredEmails = new Set<string>();
  const registeredDocuments = new Set<string>();
  const users = {
    findByEmail: (email: string) =>
      email === 'admin@ejemplo.com'
        ? {
            id: 1,
            email,
            name: 'Administrador',
            documentType: DocumentType.CITIZEN_ID,
            documentNumber: '11223344',
            passwordHash: adminPasswordHash,
            role: UserRole.ADMIN,
          }
        : email === 'ana@ejemplo.com' || registeredEmails.has(email)
        ? {
            id: 2,
            email,
            name: 'Ana',
            documentType: DocumentType.CITIZEN_ID,
            documentNumber: '12345678',
            passwordHash: '$2a$10$test',
            role: UserRole.USER,
          }
        : null,
    findByDocument: (type: DocumentType, number: string) =>
      registeredDocuments.has(`${type}:${number}`)
        ? { id: 2, email: 'ana@ejemplo.com', name: 'Ana', role: UserRole.USER }
        : null,
    identityExists: (email: string, type: DocumentType, number: string) =>
      email === 'ana@ejemplo.com' ||
      registeredEmails.has(email) ||
      registeredDocuments.has(`${type}:${number}`),
    createAccount: async (data: {
      email: string;
      name: string;
      documentType: DocumentType;
      documentNumber: string;
      passwordHash: string;
      role: UserRole;
    }) => {
      registeredEmails.add(data.email);
      registeredDocuments.add(`${data.documentType}:${data.documentNumber}`);
      return { id: 2, ...data };
    },
  };

  beforeEach(async () => {
    registeredEmails.clear();
    registeredDocuments.clear();
    adminPasswordHash = await hash('test12345', 4);
    service = new AuthService(
      new JwtService({
        secret: 'test-secret-with-at-least-thirty-two-characters',
        signOptions: { expiresIn: '1h' },
      }),
      users as never,
    );
  });

  it('debe devolver un token para un usuario válido', async () => {
    const result = await service.login('admin@ejemplo.com', 'test12345');

    expect(result.access_token).toBeDefined();
    expect(result.user.email).toBe('admin@ejemplo.com');
  });

  it('registra solo datos de identidad permitidos y asigna rol user', async () => {
    const result = await service.register(
      'luis@ejemplo.com',
      DocumentType.CITIZEN_ID,
      '987654321',
      'clave1234',
    );

    expect(result.access_token).toBeDefined();
    expect(result.user.email).toBe('luis@ejemplo.com');
    expect(result.user.role).toBe(UserRole.USER);
    expect(result.user).not.toHaveProperty('password_hash');
  });

  it('debe fallar con credenciales inválidas', async () => {
    await expect(service.login('admin@ejemplo.com', 'wrong123')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('exige contraseña alfanumérica de 8 caracteres', async () => {
    await expect(
      service.register('ana@ejemplo.com', DocumentType.CITIZEN_ID, '12345678', 'abcdefg'),
    ).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rechaza tipo de documento no permitido', async () => {
    await expect(
      service.register('ana@ejemplo.com', 'NIT' as DocumentType, '12345678', 'clave1234'),
    ).rejects.toThrow(BadRequestException);
  });

  it('rechaza correo o documento duplicado', async () => {
    await service.register(
      'luis@ejemplo.com',
      DocumentType.CITIZEN_ID,
      '987654321',
      'clave1234',
    );
    await expect(
      service.register(
        'luis@ejemplo.com',
        DocumentType.CITIZEN_ID,
        '112233445',
        'clave1234',
      ),
    ).rejects.toThrow(ConflictException);
    await expect(
      service.register(
        'otra@ejemplo.com',
        DocumentType.CITIZEN_ID,
        '987654321',
        'clave1234',
      ),
    ).rejects.toThrow(
      ConflictException,
    );
  });
});
