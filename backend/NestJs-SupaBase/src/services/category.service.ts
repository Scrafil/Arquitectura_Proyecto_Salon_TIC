import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { CategoryRepository } from '../repositories/category.repository.js';

@Injectable()
export class CategoryService {
  constructor(private readonly categoryRepository: CategoryRepository) {}

  async create(data: { name: string; description?: string }) {
    const existing = await this.categoryRepository.findByName(data.name);
    if (existing) {
      throw new ConflictException('La categoría ya existe');
    }
    return this.categoryRepository.create({
      name: data.name,
      description: data.description ?? null,
    });
  }

  async findAll() {
    return this.categoryRepository.findAll();
  }

  async findById(id: number) {
    const category = await this.categoryRepository.findById(id);
    if (!category) {
      throw new NotFoundException(`Categoría con id ${id} no encontrada`);
    }
    return category;
  }

  async update(id: number, data: Partial<{ name: string; description: string }>) {
    const category = await this.categoryRepository.update(id, data);
    if (!category) {
      throw new NotFoundException(`Categoría con id ${id} no encontrada`);
    }
    return category;
  }

  async delete(id: number) {
    const category = await this.categoryRepository.findById(id);
    if (!category) {
      throw new NotFoundException(`Categoría con id ${id} no encontrada`);
    }
    await this.categoryRepository.delete(id);
    return { message: 'Categoría eliminada correctamente' };
  }
}
