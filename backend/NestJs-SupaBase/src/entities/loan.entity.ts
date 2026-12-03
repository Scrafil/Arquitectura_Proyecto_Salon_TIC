import 'reflect-metadata';
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Person } from './person.entity.js';
import { Inventory } from './inventory.entity.js';
import { User } from './user.entity.js';
import { DATABASE_DATE_COLUMN_TYPE } from '../common/constants/database-date-column-type.js';

/**
 * Préstamo de un ítem de inventario a una persona.
 * Registra hora de salida (checkout) y momento de devolución (returned).
 */
@Entity('loans')
export class Loan {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  person_id: number;

  @ManyToOne(() => Person)
  person: Person;

  @Column()
  inventory_id: number;

  @ManyToOne(() => Inventory)
  inventory: Inventory;

  @Column({ type: 'int', default: 1 })
  quantity: number;

  @Column()
  user_id: number; // Usuario que registró el préstamo

  @ManyToOne(() => User)
  user: User;

  @Column({ type: DATABASE_DATE_COLUMN_TYPE, nullable: true })
  checkout_at: Date | null;

  @Column({ type: DATABASE_DATE_COLUMN_TYPE, nullable: true })
  expected_return_at: Date | null; // Fecha prevista de devolución

  @Column({ type: DATABASE_DATE_COLUMN_TYPE, nullable: true })
  returned_at: Date | null; // Momento en que regresa el ítem

  @Column({ length: 50, default: 'active' })
  status: string; // pending, active, returned, rejected, overdue

  @Column({
    type: DATABASE_DATE_COLUMN_TYPE,
    default: () => 'CURRENT_TIMESTAMP',
  })
  created_at: Date;
}
