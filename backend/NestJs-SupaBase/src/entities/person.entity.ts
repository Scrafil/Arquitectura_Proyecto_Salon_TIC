import 'reflect-metadata';
import { Entity, PrimaryGeneratedColumn, Column, OneToMany, Index } from 'typeorm';
import { Loan } from './loan.entity.js';
import { DocumentType } from '../common/enums/document-type.enum.js';
import { DATABASE_DATE_COLUMN_TYPE } from '../common/constants/database-date-column-type.js';

/**
 * Persona prestataria del salón TIC. A quien se le hace el préstamo del ítem.
 * Incluye el número de documento de identidad.
 */
@Index(['document_type', 'document_number'], { unique: true })
@Entity('persons')
export class Person {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 150 })
  full_name: string;

  @Column({ type: 'varchar', length: 8, default: DocumentType.CITIZEN_ID })
  document_type: DocumentType;

  @Column({ length: 50 })
  document_number: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  email: string | null;

  @Column({
    type: DATABASE_DATE_COLUMN_TYPE,
    default: () => 'CURRENT_TIMESTAMP',
  })
  created_at: Date;

  @OneToMany(() => Loan, (loan) => loan.person)
  loans: Loan[];
}
