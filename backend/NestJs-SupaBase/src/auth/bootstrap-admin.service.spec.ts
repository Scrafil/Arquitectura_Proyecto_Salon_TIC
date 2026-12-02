import { compare } from 'bcrypt';
import { DocumentType } from '../common/enums/document-type.enum.js';
import { UserRole } from '../common/enums/user-role.enum.js';
import { AuthAccount, UserRepositoryPort } from '../domain/ports/user-repository.port.js';
import { BootstrapAdminService } from './bootstrap-admin.service.js';

describe('BootstrapAdminService', () => {
  const originalEnvironment = { ...process.env };
  const account: AuthAccount = {
    id: 1,
    email: 'admin@example.com',
    name: 'admin',
    documentType: DocumentType.CITIZEN_ID,
    documentNumber: '12345678',
    passwordHash: 'hash',
    role: UserRole.ADMIN,
  };
  let users: Pick<
    UserRepositoryPort,
    'findByEmail' | 'identityExists' | 'createAccount'
  >;
  let service: BootstrapAdminService;

  beforeEach(() => {
    process.env = { ...originalEnvironment };
    delete process.env.BOOTSTRAP_ADMIN_EMAIL;
    delete process.env.BOOTSTRAP_ADMIN_PASSWORD;
    delete process.env.BOOTSTRAP_ADMIN_DOCUMENT_TYPE;
    delete process.env.BOOTSTRAP_ADMIN_DOCUMENT_NUMBER;
    users = {
      findByEmail: vi.fn().mockResolvedValue(null),
      identityExists: vi.fn().mockResolvedValue(false),
      createAccount: vi.fn().mockResolvedValue(account),
    };
    service = new BootstrapAdminService(users);
  });

  afterAll(() => {
    process.env = originalEnvironment;
  });

  it('does nothing when bootstrap credentials are not configured', async () => {
    await expect(service.onApplicationBootstrap()).resolves.toBeUndefined();
    expect(users.createAccount).not.toHaveBeenCalled();
  });

  it('requires all bootstrap identity values together', async () => {
    process.env.BOOTSTRAP_ADMIN_EMAIL = 'admin@example.com';

    await expect(service.onApplicationBootstrap()).rejects.toThrow(
      'Set BOOTSTRAP_ADMIN_EMAIL',
    );
    expect(users.createAccount).not.toHaveBeenCalled();
  });

  it('rejects a non-numeric CC document number', async () => {
    process.env.BOOTSTRAP_ADMIN_EMAIL = 'admin@example.com';
    process.env.BOOTSTRAP_ADMIN_PASSWORD = 'SecurePass123';
    process.env.BOOTSTRAP_ADMIN_DOCUMENT_NUMBER = 'administrador';

    await expect(service.onApplicationBootstrap()).rejects.toThrow(
      'must contain only digits for document type CC',
    );
    expect(users.createAccount).not.toHaveBeenCalled();
  });

  it('creates an admin once with a bcrypt password hash', async () => {
    process.env.BOOTSTRAP_ADMIN_EMAIL = ' ADMIN@EXAMPLE.COM ';
    process.env.BOOTSTRAP_ADMIN_PASSWORD = 'SecurePass123';
    process.env.BOOTSTRAP_ADMIN_DOCUMENT_NUMBER = '12345678';

    await service.onApplicationBootstrap();

    expect(users.createAccount).toHaveBeenCalledOnce();
    const created = vi.mocked(users.createAccount).mock.calls[0][0];
    expect(created.email).toBe('admin@example.com');
    expect(created.role).toBe(UserRole.ADMIN);
    expect(await compare('SecurePass123', created.passwordHash)).toBe(true);
  });

  it('does not modify an existing admin account', async () => {
    process.env.BOOTSTRAP_ADMIN_EMAIL = 'admin@example.com';
    process.env.BOOTSTRAP_ADMIN_PASSWORD = 'SecurePass123';
    process.env.BOOTSTRAP_ADMIN_DOCUMENT_NUMBER = '12345678';
    vi.mocked(users.findByEmail).mockResolvedValue(account);

    await service.onApplicationBootstrap();

    expect(users.createAccount).not.toHaveBeenCalled();
  });

  it('fails rather than promoting an existing non-admin account', async () => {
    process.env.BOOTSTRAP_ADMIN_EMAIL = 'admin@example.com';
    process.env.BOOTSTRAP_ADMIN_PASSWORD = 'SecurePass123';
    process.env.BOOTSTRAP_ADMIN_DOCUMENT_NUMBER = '12345678';
    vi.mocked(users.findByEmail).mockResolvedValue({
      ...account,
      role: UserRole.USER,
    });

    await expect(service.onApplicationBootstrap()).rejects.toThrow(
      'belongs to a non-admin account',
    );
    expect(users.createAccount).not.toHaveBeenCalled();
  });
});
