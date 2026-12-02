import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Person } from '../entities/person.entity.js';
import { DocumentType } from '../common/enums/document-type.enum.js';

@Injectable()
export class PersonRepository {
  constructor(
    @InjectRepository(Person)
    private readonly repo: Repository<Person>,
  ) {}

  async create(data: Partial<Person>): Promise<Person> {
    const person = this.repo.create(data);
    return this.repo.save(person);
  }

  async findAll(): Promise<Person[]> {
    return this.repo.find();
  }

  async findById(id: number): Promise<Person | null> {
    return this.repo.findOne({ where: { id } });
  }

  async findByDocumentNumber(documentNumber: string): Promise<Person | null> {
    return this.repo.findOne({ where: { document_number: documentNumber } });
  }

  async findByIdentity(
    documentType: DocumentType,
    documentNumber: string,
  ): Promise<Person | null> {
    return this.repo.findOne({
      where: { document_type: documentType, document_number: documentNumber },
    });
  }

  async update(id: number, data: Partial<Person>): Promise<Person | null> {
    await this.repo.update(id, data);
    return this.findById(id);
  }

  async delete(id: number): Promise<void> {
    await this.repo.delete(id);
  }
}
