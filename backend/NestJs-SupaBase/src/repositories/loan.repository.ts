import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Loan } from '../entities/loan.entity.js';
import { DocumentType } from '../common/enums/document-type.enum.js';
import { Person } from '../entities/person.entity.js';

@Injectable()
export class LoanRepository {
  constructor(
    @InjectRepository(Loan)
    private readonly repo: Repository<Loan>,
  ) {}

  async create(data: Partial<Loan>): Promise<Loan> {
    const loan = this.repo.create(data);
    return this.repo.save(loan);
  }

  async findAll(): Promise<Loan[]> {
    return this.repo.find({ relations: { person: true, inventory: true } });
  }

  async findById(id: number): Promise<Loan | null> {
    return this.repo.findOne({
      where: { id },
      relations: { person: true, inventory: true },
    });
  }

  async findByPersonId(personId: number): Promise<Loan[]> {
    return this.repo.find({ where: { person_id: personId } });
  }

  async findByPersonIdentity(
    documentType: DocumentType,
    documentNumber: string,
  ): Promise<Loan[]> {
    const people = await this.repo.manager.getRepository(Person).find({
      where: { document_type: documentType, document_number: documentNumber },
      select: { id: true },
    });
    if (people.length === 0) {
      return [];
    }

    return this.repo.find({
      where: { person_id: In(people.map((person) => person.id)) },
      relations: { person: true, inventory: true },
      order: { created_at: 'DESC' },
    });
  }

  async findActiveByInventoryId(inventoryId: number): Promise<Loan | null> {
    return this.repo.findOne({
      where: { inventory_id: inventoryId, status: 'active' },
    });
  }

  async update(id: number, data: Partial<Loan>): Promise<Loan | null> {
    await this.repo.update(id, data);
    return this.findById(id);
  }

  async delete(id: number): Promise<void> {
    await this.repo.delete(id);
  }
}
