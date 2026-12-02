import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserController } from '../controllers/user.controller.js';
import { UserService } from '../services/user.service.js';
import { UserRepository } from '../repositories/user.repository.js';
import { User } from '../entities/user.entity.js';
import { USER_REPOSITORY } from '../domain/ports/user-repository.port.js';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [UserController],
  providers: [
    UserService,
    UserRepository,
    { provide: USER_REPOSITORY, useExisting: UserRepository },
  ],
  exports: [UserService, UserRepository, USER_REPOSITORY],
})
export class UserModule {}
