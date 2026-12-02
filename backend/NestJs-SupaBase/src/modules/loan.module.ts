import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoanController } from '../controllers/loan.controller.js';
import { LoanService } from '../services/loan.service.js';
import { LoanRepository } from '../repositories/loan.repository.js';
import { Loan } from '../entities/loan.entity.js';
import { Inventory } from '../entities/inventory.entity.js';
import { Person } from '../entities/person.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Loan, Inventory, Person])],
  controllers: [LoanController],
  providers: [LoanService, LoanRepository],
  exports: [LoanService, LoanRepository],
})
export class LoanModule {}
