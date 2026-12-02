import 'reflect-metadata';
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToOne } from 'typeorm';
import { Category } from './category.entity.js';
import { DATABASE_DATE_COLUMN_TYPE } from '../common/constants/database-date-column-type.js';

/**
 * Ítem de stock tecnológico del inventario del salón TIC.
 * Registra cantidad total, disponible, categoría y fecha/hora de registro de stock.
 */
@Entity('inventory')
export class Inventory {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 100, unique: true, nullable: true })
  internal_code: string | null;

  @Column()
  category_id: number;

  @ManyToOne(() => Category, { nullable: true })
  category: Category;

  @Column({ default: 0 })
  total_quantity: number;

  @Column({ default: 0 })
  available_quantity: number;

  @Column({
    type: DATABASE_DATE_COLUMN_TYPE,
    default: () => 'CURRENT_TIMESTAMP',
  })
  registered_at: Date; // Hora de registro de stock

  @Column({ length: 50, default: 'active' })
  status: string; // active, inactive, maintenance

  @Column({
    type: DATABASE_DATE_COLUMN_TYPE,
    default: () => 'CURRENT_TIMESTAMP',
  })
  created_at: Date;
}
