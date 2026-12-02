import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MoreThan } from 'typeorm';
import { Inventory } from '../entities/inventory.entity.js';

@Injectable()
export class InventoryRepository {
  constructor(
    @InjectRepository(Inventory)
    private readonly repo: Repository<Inventory>,
  ) {}

  async create(data: Partial<Inventory>): Promise<Inventory> {
    const item = this.repo.create(data);
    return this.repo.save(item);
  }

  async findAll(): Promise<Inventory[]> {
    return this.repo.find({ relations: { category: true } });
  }

  async findVisible(): Promise<Inventory[]> {
    return this.repo.find({
      where: { status: 'active' },
      relations: { category: true },
    });
  }

  async findAvailable(): Promise<Inventory[]> {
    return this.repo.find({
      where: { status: 'active', available_quantity: MoreThan(0) },
      relations: { category: true },
    });
  }

  async findById(id: number): Promise<Inventory | null> {
    return this.repo.findOne({ where: { id }, relations: { category: true } });
  }

  async update(id: number, data: Partial<Inventory>): Promise<Inventory | null> {
    await this.repo.update(id, data);
    return this.findById(id);
  }

  async delete(id: number): Promise<void> {
    await this.repo.delete(id);
  }

  async decrementAvailable(id: number, quantity: number = 1): Promise<void> {
    await this.repo.decrement({ id }, 'available_quantity', quantity);
  }

  async incrementAvailable(id: number, quantity: number = 1): Promise<void> {
    await this.repo.increment({ id }, 'available_quantity', quantity);
  }
}
