import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { LoanRepository } from '../repositories/loan.repository.js';
import { RabbitMQService } from '../rabbitmq/rabbitmq.service.js';
import { AuthenticatedUser } from '../common/types/authenticated-user.js';
import { UserRole } from '../common/enums/user-role.enum.js';
import { User } from '../entities/user.entity.js';
import { Person } from '../entities/person.entity.js';
import { Inventory } from '../entities/inventory.entity.js';
import { Loan } from '../entities/loan.entity.js';

@Injectable()
export class LoanService {
  constructor(
    private readonly loanRepository: LoanRepository,
    private readonly rabbitMQ: RabbitMQService,
    private readonly dataSource: DataSource,
  ) {}

  async create(
    data: {
      person_id?: number;
      inventory_id: number;
      quantity?: number;
      expected_return_at?: Date;
    },
    actor: AuthenticatedUser,
  ) {
    if (!Number.isInteger(data.inventory_id) || data.inventory_id <= 0) {
      throw new BadRequestException('El ítem de inventario no es válido');
    }
    const quantity = data.quantity ?? 1;
    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      throw new BadRequestException('La cantidad solicitada debe ser un entero positivo');
    }

    const loan = await this.dataSource.transaction(async (manager) => {
      const users = manager.getRepository(User);
      const persons = manager.getRepository(Person);
      const inventory = manager.getRepository(Inventory);
      const loans = manager.getRepository(Loan);
      const item = await inventory.findOne({ where: { id: data.inventory_id } });

      if (!item || item.status !== 'active') {
        throw new NotFoundException('Ítem de inventario no encontrado o inactivo');
      }
      if (item.available_quantity < quantity) {
        throw new ConflictException('No hay suficiente stock disponible de este ítem');
      }

      let person: Person | null;
      const isUserRequest = actor.role === UserRole.USER;
      if (isUserRequest) {
        const account = await users.findOne({ where: { id: actor.id } });
        if (!account?.document_number) {
          throw new ConflictException('La cuenta no tiene documento asociado');
        }

        person =
          (await persons.findOne({
            where: {
              document_type: account.document_type,
              document_number: account.document_number,
            },
          })) ??
          (await persons.save(
            persons.create({
              full_name: account.name,
              document_type: account.document_type,
              document_number: account.document_number,
              email: account.email,
              phone: null,
            }),
          ));

        const pending = await loans.findOne({
          where: {
            person_id: person.id,
            inventory_id: item.id,
            status: 'pending',
          },
        });
        if (pending) {
          throw new ConflictException('Ya existe una solicitud pendiente para este ítem');
        }
      } else {
        if (!data.person_id) {
          throw new BadRequestException('Debe seleccionar la persona prestataria');
        }
        person = await persons.findOne({ where: { id: data.person_id } });
        if (!person) {
          throw new NotFoundException(`Persona con id ${data.person_id} no encontrada`);
        }
        await this.reserveQuantity(manager, item.id, quantity);
      }

      return loans.save(
        loans.create({
          person_id: person.id,
          inventory_id: item.id,
          quantity,
          user_id: actor.id,
          checkout_at: isUserRequest ? null : new Date(),
          expected_return_at: data.expected_return_at ?? null,
          returned_at: null,
          status: isUserRequest ? 'pending' : 'active',
        }),
      );
    });

    if (loan.status === 'active') {
      await this.rabbitMQ.publishLoanCreated({
        loan_id: loan.id,
        person_id: loan.person_id,
        inventory_id: loan.inventory_id,
        quantity: loan.quantity,
        user_id: loan.user_id,
        checkout_at: loan.checkout_at,
        status: loan.status,
      });
    }
    return loan;
  }

  async findAll() {
    return this.loanRepository.findAll();
  }

  async findMine(userId: number) {
    const account = await this.dataSource.getRepository(User).findOne({
      where: { id: userId },
    });
    if (!account?.document_number) {
      throw new NotFoundException('Cuenta o documento asociado no encontrado');
    }
    return this.loanRepository.findByPersonIdentity(
      account.document_type,
      account.document_number,
    );
  }

  async findById(id: number, actor: AuthenticatedUser) {
    const loan = await this.loanRepository.findById(id);
    if (!loan) {
      throw new NotFoundException(`Préstamo con id ${id} no encontrado`);
    }
    if (actor.role === UserRole.USER) {
      const ownedLoans = await this.findMine(actor.id);
      if (!ownedLoans.some((ownedLoan) => ownedLoan.id === id)) {
        throw new NotFoundException(`Préstamo con id ${id} no encontrado`);
      }
    }
    return loan;
  }

  async findByPersonId(personId: number) {
    return this.loanRepository.findByPersonId(personId);
  }

  async approve(id: number) {
    const loan = await this.dataSource.transaction(async (manager) => {
      const loans = manager.getRepository(Loan);
      const current = await loans.findOne({ where: { id } });
      if (!current) {
        throw new NotFoundException(`Préstamo con id ${id} no encontrado`);
      }
      if (current.status !== 'pending') {
        throw new ConflictException('Solo se pueden aprobar solicitudes pendientes');
      }

      await this.reserveQuantity(manager, current.inventory_id, current.quantity);
      const result = await loans
        .createQueryBuilder()
        .update(Loan)
        .set({ status: 'active', checkout_at: new Date() })
        .where('id = :id AND status = :status', { id, status: 'pending' })
        .execute();
      if (!result.affected) {
        throw new ConflictException('La solicitud ya fue procesada');
      }
      return loans.findOne({ where: { id } });
    });

    if (!loan) {
      throw new NotFoundException(`Préstamo con id ${id} no encontrado`);
    }
    await this.rabbitMQ.publishLoanCreated({
      loan_id: loan.id,
      person_id: loan.person_id,
      inventory_id: loan.inventory_id,
      quantity: loan.quantity,
      user_id: loan.user_id,
      checkout_at: loan.checkout_at,
      status: loan.status,
    });
    return this.loanRepository.findById(id);
  }

  async reject(id: number) {
    const result = await this.dataSource
      .getRepository(Loan)
      .createQueryBuilder()
      .update(Loan)
      .set({ status: 'rejected' })
      .where('id = :id AND status = :status', { id, status: 'pending' })
      .execute();
    if (!result.affected) {
      const existing = await this.loanRepository.findById(id);
      if (!existing) {
        throw new NotFoundException(`Préstamo con id ${id} no encontrado`);
      }
      throw new ConflictException('Solo se pueden rechazar solicitudes pendientes');
    }
    return this.loanRepository.findById(id);
  }

  async returnItem(id: number) {
    const updated = await this.dataSource.transaction(async (manager) => {
      const loans = manager.getRepository(Loan);
      const current = await loans.findOne({ where: { id } });
      if (!current) {
        throw new NotFoundException(`Préstamo con id ${id} no encontrado`);
      }
      if (current.status !== 'active') {
        throw new ConflictException('Solo se pueden devolver préstamos activos');
      }

      const result = await loans
        .createQueryBuilder()
        .update(Loan)
        .set({ returned_at: new Date(), status: 'returned' })
        .where('id = :id AND status = :status', { id, status: 'active' })
        .execute();
      if (!result.affected) {
        throw new ConflictException('El préstamo ya fue procesado');
      }
      await manager.getRepository(Inventory).increment(
        { id: current.inventory_id },
        'available_quantity',
        current.quantity,
      );
      return loans.findOne({ where: { id } });
    });

    if (!updated) {
      throw new NotFoundException(`Préstamo con id ${id} no encontrado`);
    }
    await this.rabbitMQ.publishLoanReturned({
      loan_id: updated.id,
      person_id: updated.person_id,
      inventory_id: updated.inventory_id,
      quantity: updated.quantity,
      user_id: updated.user_id,
      checkout_at: updated.checkout_at,
      returned_at: updated.returned_at,
      status: updated.status,
    });
    return this.loanRepository.findById(id);
  }

  async update(id: number, data: { expected_return_at?: Date }) {
    const loan = await this.loanRepository.update(id, data);
    if (!loan) {
      throw new NotFoundException(`Préstamo con id ${id} no encontrado`);
    }
    return loan;
  }

  async delete(id: number) {
    const loan = await this.loanRepository.findById(id);
    if (!loan) {
      throw new NotFoundException(`Préstamo con id ${id} no encontrado`);
    }
    if (loan.status === 'active' || loan.status === 'pending') {
      throw new ConflictException('No se puede eliminar un préstamo pendiente o activo');
    }
    await this.loanRepository.delete(id);
    return { message: 'Préstamo eliminado correctamente' };
  }

  private async reserveQuantity(
    manager: EntityManager,
    inventoryId: number,
    quantity: number,
  ): Promise<void> {
    const result = await manager
      .getRepository(Inventory)
      .createQueryBuilder()
      .update(Inventory)
      .set({ available_quantity: () => 'available_quantity - :quantity' })
      .where(
        'id = :id AND status = :status AND available_quantity >= :quantity',
        { id: inventoryId, status: 'active', quantity },
      )
      .execute();
    if (!result.affected) {
      throw new ConflictException('No hay suficiente stock disponible de este ítem');
    }
  }
}
