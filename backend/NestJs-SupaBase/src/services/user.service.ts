import { Injectable, NotFoundException } from '@nestjs/common';
import { UserRepository } from '../repositories/user.repository.js';
import { UserRole } from '../common/enums/user-role.enum.js';

@Injectable()
export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  async findAll() {
    return this.userRepository.findPublicUsers();
  }

  async findById(id: number) {
    const user = await this.userRepository.findPublicById(id);
    if (!user) {
      throw new NotFoundException(`Usuario con id ${id} no encontrado`);
    }
    return user;
  }

  async updateRole(id: number, role: UserRole) {
    const user = await this.userRepository.updateRole(id, role);
    if (!user) {
      throw new NotFoundException(`Usuario con id ${id} no encontrado`);
    }
    return this.findById(id);
  }

  async delete(id: number) {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new NotFoundException(`Usuario con id ${id} no encontrado`);
    }
    await this.userRepository.delete(id);
    return { message: 'Usuario eliminado correctamente' };
  }
}
