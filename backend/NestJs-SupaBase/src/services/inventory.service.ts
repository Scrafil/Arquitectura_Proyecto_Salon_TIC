import { Injectable, NotFoundException } from '@nestjs/common';
import { InventoryRepository } from '../repositories/inventory.repository.js';
import { CategoryRepository } from '../repositories/category.repository.js';
import { RabbitMQService } from '../rabbitmq/rabbitmq.service.js';

@Injectable()
export class InventoryService {
  constructor(
    private readonly inventoryRepository: InventoryRepository,
    private readonly categoryRepository: CategoryRepository,
    private readonly rabbitMQ: RabbitMQService,
  ) {}

  async create(data: {
    name: string;
    internal_code?: string;
    category_id: number;
    total_quantity: number;
  }) {
    const category = await this.categoryRepository.findById(data.category_id);
    if (!category) {
      throw new NotFoundException(`Categoría con id ${data.category_id} no encontrada`);
    }

    const item = await this.inventoryRepository.create({
      name: data.name,
      internal_code: data.internal_code ?? null,
      category_id: data.category_id,
      total_quantity: data.total_quantity,
      available_quantity: data.total_quantity,
      status: 'active',
    });

    // Publicar evento de stock registrado vía RabbitMQ
    await this.rabbitMQ.publishStockRegistered({
      inventory_id: item.id,
      name: item.name,
      internal_code: item.internal_code,
      category_id: item.category_id,
      total_quantity: item.total_quantity,
      available_quantity: item.available_quantity,
      registered_at: item.registered_at,
    });

    return item;
  }

  async findAll() {
    return this.inventoryRepository.findAll();
  }

  async findVisible() {
    return this.inventoryRepository.findVisible();
  }

  async findAvailable() {
    return this.inventoryRepository.findAvailable();
  }

  async findById(id: number) {
    const item = await this.inventoryRepository.findById(id);
    if (!item) {
      throw new NotFoundException(`Ítem de inventario con id ${id} no encontrado`);
    }
    return item;
  }

  async update(id: number, data: Partial<{ name: string; category_id: number; total_quantity: number; status: string }>) {
    if (data.category_id) {
      const category = await this.categoryRepository.findById(data.category_id);
      if (!category) {
        throw new NotFoundException(`Categoría con id ${data.category_id} no encontrada`);
      }
    }
    const item = await this.inventoryRepository.update(id, data);
    if (!item) {
      throw new NotFoundException(`Ítem de inventario con id ${id} no encontrado`);
    }
    return item;
  }

  async delete(id: number) {
    const item = await this.inventoryRepository.findById(id);
    if (!item) {
      throw new NotFoundException(`Ítem de inventario con id ${id} no encontrado`);
    }
    await this.inventoryRepository.delete(id);
    return { message: 'Ítem de inventario eliminado correctamente' };
  }

  async incrementAvailable(id: number, quantity: number = 1): Promise<void> {
    await this.inventoryRepository.incrementAvailable(id, quantity);
  }
}
