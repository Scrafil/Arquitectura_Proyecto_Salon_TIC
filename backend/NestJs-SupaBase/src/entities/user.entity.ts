import 'reflect-metadata';
import { Entity, PrimaryGeneratedColumn, Column, OneToMany, Index } from 'typeorm';
import { Loan } from './loan.entity.js';
import { DocumentType } from '../common/enums/document-type.enum.js';
import { DATABASE_DATE_COLUMN_TYPE } from '../common/constants/database-date-column-type.js';

/**
 * Usuario del sistema (quien gestiona el inventario y los préstamos).
 * Diferente de la Persona prestataria.
 */
@Index(['document_type', 'document_number'], { unique: true })
@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  name: string;

  @Column({ length: 150, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 8, default: DocumentType.CITIZEN_ID })
  document_type: DocumentType;

  @Column({ type: 'varchar', length: 50, nullable: true })
  document_number: string | null;

  @Column({ length: 255 })
  password_hash: string;

  @Column({ length: 50, default: 'user' })
  role: string;

  @Column({
    type: DATABASE_DATE_COLUMN_TYPE,
    default: () => 'CURRENT_TIMESTAMP',
  })
  created_at: Date;

  @OneToMany(() => Loan, (loan) => loan.user)
  loans: Loan[];
}
