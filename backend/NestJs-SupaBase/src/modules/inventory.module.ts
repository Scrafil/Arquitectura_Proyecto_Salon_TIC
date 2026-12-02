import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryController } from '../controllers/inventory.controller.js';
import { InventoryService } from '../services/inventory.service.js';
import { InventoryRepository } from '../repositories/inventory.repository.js';
import { CategoryRepository } from '../repositories/category.repository.js';
import { Inventory } from '../entities/inventory.entity.js';
import { Category } from '../entities/category.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Inventory, Category])],
  controllers: [InventoryController],
  providers: [InventoryService, InventoryRepository, CategoryRepository],
  exports: [InventoryService, InventoryRepository],
})
export class InventoryModule {}
