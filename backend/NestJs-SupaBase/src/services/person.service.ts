import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PersonRepository } from '../repositories/person.repository.js';
import { DocumentType } from '../common/enums/document-type.enum.js';

@Injectable()
export class PersonService {
  constructor(private readonly personRepository: PersonRepository) {}

  async create(data: {
    full_name: string;
    document_type?: DocumentType;
    document_number: string;
    phone?: string;
    email?: string;
  }) {
    const documentType = data.document_type ?? DocumentType.CITIZEN_ID;
    const existing = await this.personRepository.findByIdentity(
      documentType,
      data.document_number,
    );
    if (existing) {
      throw new ConflictException('El número de documento ya está registrado');
    }
    return this.personRepository.create({
      full_name: data.full_name,
      document_type: documentType,
      document_number: data.document_number,
      phone: data.phone ?? null,
      email: data.email ?? null,
    });
  }

  async findAll() {
    return this.personRepository.findAll();
  }

  async findById(id: number) {
    const person = await this.personRepository.findById(id);
    if (!person) {
      throw new NotFoundException(`Persona con id ${id} no encontrada`);
    }
    return person;
  }

  async findByDocumentNumber(documentNumber: string) {
    const person = await this.personRepository.findByDocumentNumber(documentNumber);
    if (!person) {
      throw new NotFoundException(`Persona con documento ${documentNumber} no encontrada`);
    }
    return person;
  }

  async update(id: number, data: Partial<{ full_name: string; phone: string; email: string }>) {
    const person = await this.personRepository.update(id, data);
    if (!person) {
      throw new NotFoundException(`Persona con id ${id} no encontrada`);
    }
    return person;
  }

  async delete(id: number) {
    const person = await this.personRepository.findById(id);
    if (!person) {
      throw new NotFoundException(`Persona con id ${id} no encontrada`);
    }
    await this.personRepository.delete(id);
    return { message: 'Persona eliminada correctamente' };
  }
}
