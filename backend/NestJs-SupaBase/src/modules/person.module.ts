import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PersonController } from '../controllers/person.controller.js';
import { PersonService } from '../services/person.service.js';
import { PersonRepository } from '../repositories/person.repository.js';
import { Person } from '../entities/person.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Person])],
  controllers: [PersonController],
  providers: [PersonService, PersonRepository],
  exports: [PersonService, PersonRepository],
})
export class PersonModule {}
