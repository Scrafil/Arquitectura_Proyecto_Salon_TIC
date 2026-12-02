import { DocumentType } from '../../common/enums/document-type.enum.js';
import { UserRole } from '../../common/enums/user-role.enum.js';

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');

export interface AuthAccount {
  id: number;
  email: string;
  name: string;
  documentType: DocumentType;
  documentNumber: string | null;
  passwordHash: string;
  role: UserRole;
}

export interface NewAuthAccount {
  name: string;
  email: string;
  documentType: DocumentType;
  documentNumber: string;
  passwordHash: string;
  role: UserRole;
}

export interface UserSummary {
  id: number;
  name: string;
  email: string;
  document_type: DocumentType;
  document_number: string | null;
  role: UserRole;
  created_at: Date;
}

export interface UserRepositoryPort {
  findByEmail(email: string): Promise<AuthAccount | null>;
  findAccountById(id: number): Promise<AuthAccount | null>;
  findByDocument(
    documentType: DocumentType,
    documentNumber: string,
  ): Promise<AuthAccount | null>;
  identityExists(
    email: string,
    documentType: DocumentType,
    documentNumber: string,
  ): Promise<boolean>;
  createAccount(data: NewAuthAccount): Promise<AuthAccount>;
  findPublicUsers(): Promise<UserSummary[]>;
  findPublicById(id: number): Promise<UserSummary | null>;
  updateRole(id: number, role: UserRole): Promise<AuthAccount | null>;
}
