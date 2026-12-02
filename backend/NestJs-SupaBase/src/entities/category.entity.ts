import 'reflect-metadata';
import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Inventory } from './inventory.entity.js';

/**
 * Categoría de los ítems de stock tecnológico del salón TIC.
 * Ejemplos: Computo, Audio, Redes, Accesorios, Proyección.
 */
@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100, unique: true })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  created_at: Date;

  @OneToMany(() => Inventory, (inventory) => inventory.category)
  inventory: Inventory[];
}
