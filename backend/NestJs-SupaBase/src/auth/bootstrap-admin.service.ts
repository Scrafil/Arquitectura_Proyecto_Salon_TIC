import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  Inject,
} from '@nestjs/common';
import { hash } from 'bcrypt';
import { DocumentType } from '../common/enums/document-type.enum.js';
import { UserRole } from '../common/enums/user-role.enum.js';
import {
  USER_REPOSITORY,
  UserRepositoryPort,
} from '../domain/ports/user-repository.port.js';

@Injectable()
export class BootstrapAdminService implements OnApplicationBootstrap {
  private readonly logger = new Logger(BootstrapAdminService.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly users: Pick<
      UserRepositoryPort,
      'findByEmail' | 'identityExists' | 'createAccount'
    >,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
    const documentNumber = process.env.BOOTSTRAP_ADMIN_DOCUMENT_NUMBER?.trim();
    const requested = Boolean(email || password || documentNumber);

    if (!requested) {
      return;
    }

    if (!email || !password || !documentNumber) {
      throw new Error(
        'Set BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_PASSWORD and BOOTSTRAP_ADMIN_DOCUMENT_NUMBER together',
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('BOOTSTRAP_ADMIN_EMAIL must be a valid email address');
    }

    if (!/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/.test(password)) {
      throw new Error(
        'BOOTSTRAP_ADMIN_PASSWORD must be alphanumeric and at least 8 characters',
      );
    }

    if (documentNumber.length > 50) {
      throw new Error('BOOTSTRAP_ADMIN_DOCUMENT_NUMBER must be 50 characters or fewer');
    }

    const documentType =
      process.env.BOOTSTRAP_ADMIN_DOCUMENT_TYPE ?? DocumentType.CITIZEN_ID;
    if (!Object.values(DocumentType).includes(documentType as DocumentType)) {
      throw new Error('BOOTSTRAP_ADMIN_DOCUMENT_TYPE is not supported');
    }
    if (
      documentType === DocumentType.CITIZEN_ID &&
      !/^\d+$/.test(documentNumber)
    ) {
      throw new Error(
        'BOOTSTRAP_ADMIN_DOCUMENT_NUMBER must contain only digits for document type CC',
      );
    }

    const existing = await this.users.findByEmail(email);
    if (existing) {
      if (existing.role !== UserRole.ADMIN) {
        throw new Error(
          'BOOTSTRAP_ADMIN_EMAIL belongs to a non-admin account; no role or credentials were changed',
        );
      }
      this.logger.log('Configured bootstrap administrator already exists');
      return;
    }

    if (
      await this.users.identityExists(
        email,
        documentType as DocumentType,
        documentNumber,
      )
    ) {
      throw new Error(
        'Bootstrap administrator identity conflicts with an existing account',
      );
    }

    await this.users.createAccount({
      name: email.split('@')[0],
      email,
      documentType: documentType as DocumentType,
      documentNumber,
      passwordHash: await hash(password, 10),
      role: UserRole.ADMIN,
    });

    this.logger.log('Configured bootstrap administrator provisioned');
  }
}
