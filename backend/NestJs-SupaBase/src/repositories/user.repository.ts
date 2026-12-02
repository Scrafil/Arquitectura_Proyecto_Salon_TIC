import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity.js';
import { DocumentType } from '../common/enums/document-type.enum.js';
import { UserRole } from '../common/enums/user-role.enum.js';
import {
  AuthAccount,
  NewAuthAccount,
  UserRepositoryPort,
  UserSummary,
} from '../domain/ports/user-repository.port.js';

@Injectable()
export class UserRepository implements UserRepositoryPort {
  constructor(
    @InjectRepository(User)
    private readonly repo: Repository<User>,
  ) {}

  async create(data: Partial<User>): Promise<User> {
    const user = this.repo.create(data);
    return this.repo.save(user);
  }

  async findAll(): Promise<User[]> {
    return this.repo.find();
  }

  async findById(id: number): Promise<User | null> {
    return this.repo.findOne({ where: { id } });
  }

  async findByEmail(email: string): Promise<AuthAccount | null> {
    const user = await this.repo.findOne({ where: { email } });
    return user ? this.toAuthAccount(user) : null;
  }

  async findAccountById(id: number): Promise<AuthAccount | null> {
    const user = await this.findById(id);
    return user ? this.toAuthAccount(user) : null;
  }

  async findByDocument(
    documentType: DocumentType,
    documentNumber: string,
  ): Promise<AuthAccount | null> {
    const user = await this.repo.findOne({
      where: { document_type: documentType, document_number: documentNumber },
    });
    return user ? this.toAuthAccount(user) : null;
  }

  async identityExists(
    email: string,
    documentType: DocumentType,
    documentNumber: string,
  ): Promise<boolean> {
    const user = await this.repo.findOne({
      where: [
        { email },
        { document_type: documentType, document_number: documentNumber },
      ],
      select: { id: true },
    });
    return user !== null;
  }

  async createAccount(data: NewAuthAccount): Promise<AuthAccount> {
    const user = await this.repo.save(
      this.repo.create({
        name: data.name,
        email: data.email,
        document_type: data.documentType,
        document_number: data.documentNumber,
        password_hash: data.passwordHash,
        role: data.role,
      }),
    );
    return this.toAuthAccount(user);
  }

  async findPublicUsers(): Promise<UserSummary[]> {
    const users = await this.repo.find({
      select: {
        id: true,
        name: true,
        email: true,
        document_type: true,
        document_number: true,
        role: true,
        created_at: true,
      },
      order: { id: 'ASC' },
    });
    return users.map((user) => this.toUserSummary(user));
  }

  async findPublicById(id: number): Promise<UserSummary | null> {
    const user = await this.repo.findOne({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        document_type: true,
        document_number: true,
        role: true,
        created_at: true,
      },
    });
    return user ? this.toUserSummary(user) : null;
  }

  async updateRole(id: number, role: UserRole): Promise<AuthAccount | null> {
    await this.repo.update(id, { role });
    const user = await this.findById(id);
    return user ? this.toAuthAccount(user) : null;
  }

  async update(id: number, data: Partial<User>): Promise<User | null> {
    await this.repo.update(id, data);
    return this.findById(id);
  }

  async delete(id: number): Promise<void> {
    await this.repo.delete(id);
  }

  private toAuthAccount(user: User): AuthAccount {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      documentType: user.document_type,
      documentNumber: user.document_number,
      passwordHash: user.password_hash,
      role: user.role as UserRole,
    };
  }

  private toUserSummary(user: User): UserSummary {
    const role = Object.values(UserRole).find((value) => value === user.role);
    if (!role) {
      throw new Error(`User ${user.id} has an unsupported role in storage`);
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      document_type: user.document_type,
      document_number: user.document_number,
      role,
      created_at: user.created_at,
    };
  }
}
