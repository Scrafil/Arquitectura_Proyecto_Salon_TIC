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
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { PersonService } from '../services/person.service.js';
import { CreatePersonDto } from '../dtos/create-person.dto.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../common/enums/user-role.enum.js';

@ApiTags('persons')
@ApiBearerAuth()
@Controller('persons')
export class PersonController {
  constructor(private readonly personService: PersonService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registrar una persona prestataria' })
  @ApiResponse({ status: 201, description: 'Persona registrada exitosamente' })
  @ApiResponse({ status: 400, description: 'Datos inválidos o documento duplicado' })
  async create(@Body() dto: CreatePersonDto) {
    return this.personService.create({
      full_name: dto.full_name,
      document_type: dto.document_type,
      document_number: dto.document_number,
      phone: dto.phone,
      email: dto.email,
    });
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.USER)
  @ApiOperation({ summary: 'Listar todas las personas' })
  @ApiResponse({ status: 200, description: 'Lista de personas' })
  async findAll() {
    return this.personService.findAll();
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.USER)
  @ApiOperation({ summary: 'Obtener persona por ID' })
  @ApiResponse({ status: 200, description: 'Persona encontrada' })
  @ApiResponse({ status: 404, description: 'Persona no encontrada' })
  async findById(@Param('id') id: string) {
    return this.personService.findById(parseInt(id, 10));
  }

  @Get('document/:documentNumber')
  @Roles(UserRole.ADMIN, UserRole.USER)
  @ApiOperation({ summary: 'Buscar persona por número de documento' })
  @ApiResponse({ status: 200, description: 'Persona encontrada' })
  @ApiResponse({ status: 404, description: 'Persona no encontrada' })
  async findByDocumentNumber(@Param('documentNumber') documentNumber: string) {
    return this.personService.findByDocumentNumber(documentNumber);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Actualizar persona por ID' })
  @ApiResponse({ status: 200, description: 'Persona actualizada' })
  @ApiResponse({ status: 404, description: 'Persona no encontrada' })
  async update(@Param('id') id: string, @Body() body: Partial<CreatePersonDto>) {
    return this.personService.update(parseInt(id, 10), body);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Eliminar persona por ID' })
  @ApiResponse({ status: 200, description: 'Persona eliminada' })
  @ApiResponse({ status: 404, description: 'Persona no encontrada' })
  async delete(@Param('id') id: string) {
    return this.personService.delete(parseInt(id, 10));
  }
}
