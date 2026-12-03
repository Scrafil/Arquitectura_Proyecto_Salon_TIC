import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { LoanService } from '../services/loan.service.js';
import { CreateLoanDto } from '../dtos/create-loan.dto.js';
import { UpdateLoanDto } from '../dtos/update-loan.dto.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../common/enums/user-role.enum.js';
import { AuthenticatedRequest } from '../common/types/authenticated-user.js';

@ApiTags('loans')
@ApiBearerAuth()
@Controller('loans')
export class LoanController {
  constructor(private readonly loanService: LoanService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.USER)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registrar préstamo (salida de ítem)' })
  @ApiResponse({ status: 201, description: 'Préstamo registrado exitosamente' })
  @ApiResponse({ status: 400, description: 'Datos inválidos, sin stock o ítem ya prestado' })
  async create(@Body() dto: CreateLoanDto, @Req() req: AuthenticatedRequest) {
    return this.loanService.create(
      {
        person_id: dto.person_id,
        inventory_id: dto.inventory_id,
        quantity: dto.quantity,
        expected_return_at: dto.expected_return_at,
      },
      req.user,
    );
  }

  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Listar todos los préstamos' })
  @ApiResponse({ status: 200, description: 'Lista de préstamos' })
  async findAll() {
    return this.loanService.findAll();
  }

  @Get('me')
  @Roles(UserRole.USER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Listar préstamos asociados a mi documento' })
  async findMine(@Req() req: AuthenticatedRequest) {
    return this.loanService.findMine(req.user.id);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.USER)
  @ApiOperation({ summary: 'Obtener préstamo por ID' })
  @ApiResponse({ status: 200, description: 'Préstamo encontrado' })
  @ApiResponse({ status: 404, description: 'Préstamo no encontrado' })
  async findById(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.loanService.findById(parseInt(id, 10), req.user);
  }

  @Get('person/:personId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Listar préstamos de una persona' })
  @ApiResponse({ status: 200, description: 'Préstamos de la persona' })
  async findByPerson(@Param('personId') personId: string) {
    return this.loanService.findByPersonId(parseInt(personId, 10));
  }

  @Patch(':id/return')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Registrar devolución de ítem' })
  @ApiResponse({ status: 200, description: 'Ítem devuelto exitosamente' })
  @ApiResponse({ status: 404, description: 'Préstamo no encontrado' })
  @ApiResponse({ status: 409, description: 'El ítem ya fue devuelto' })
  async returnItem(@Param('id') id: string) {
    return this.loanService.returnItem(parseInt(id, 10));
  }

  @Patch(':id/approve')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Aprobar una solicitud y reservar stock' })
  async approve(@Param('id') id: string) {
    return this.loanService.approve(parseInt(id, 10));
  }

  @Patch(':id/reject')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rechazar una solicitud pendiente' })
  async reject(@Param('id') id: string) {
    return this.loanService.reject(parseInt(id, 10));
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Actualizar préstamo por ID' })
  @ApiResponse({ status: 200, description: 'Préstamo actualizado' })
  @ApiResponse({ status: 404, description: 'Préstamo no encontrado' })
  async update(@Param('id') id: string, @Body() body: UpdateLoanDto) {
    return this.loanService.update(parseInt(id, 10), body);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Eliminar préstamo por ID' })
  @ApiResponse({ status: 200, description: 'Préstamo eliminado' })
  @ApiResponse({ status: 404, description: 'Préstamo no encontrado' })
  async delete(@Param('id') id: string) {
    return this.loanService.delete(parseInt(id, 10));
  }
}
