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
import { InventoryService } from '../services/inventory.service.js';
import { CreateInventoryDto } from '../dtos/create-inventory.dto.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../common/enums/user-role.enum.js';
import { AuthenticatedRequest } from '../common/types/authenticated-user.js';

@ApiTags('inventory')
@ApiBearerAuth()
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registrar nuevo ítem de stock tecnológico' })
  @ApiResponse({ status: 201, description: 'Ítem registrado exitosamente' })
  @ApiResponse({ status: 400, description: 'Datos inválidos o categoría no encontrada' })
  async create(@Body() dto: CreateInventoryDto) {
    return this.inventoryService.create({
      name: dto.name,
      internal_code: dto.internal_code,
      category_id: dto.category_id,
      total_quantity: dto.total_quantity,
    });
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.USER)
  @ApiOperation({ summary: 'Listar todo el inventario' })
  @ApiResponse({ status: 200, description: 'Lista de ítems de inventario' })
  async findAll(@Req() req: AuthenticatedRequest) {
    return req.user.role === UserRole.ADMIN
      ? this.inventoryService.findAll()
      : this.inventoryService.findVisible();
  }

  @Get('available')
  @Roles(UserRole.ADMIN, UserRole.USER)
  @ApiOperation({ summary: 'Listar ítems con stock disponible' })
  @ApiResponse({ status: 200, description: 'Ítems disponibles' })
  async findAvailable() {
    return this.inventoryService.findAvailable();
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.USER)
  @ApiOperation({ summary: 'Obtener ítem de inventario por ID' })
  @ApiResponse({ status: 200, description: 'Ítem encontrado' })
  @ApiResponse({ status: 404, description: 'Ítem no encontrado' })
  async findById(@Param('id') id: string) {
    return this.inventoryService.findById(parseInt(id, 10));
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Actualizar ítem de inventario por ID' })
  @ApiResponse({ status: 200, description: 'Ítem actualizado' })
  @ApiResponse({ status: 404, description: 'Ítem no encontrado' })
  async update(@Param('id') id: string, @Body() body: Partial<CreateInventoryDto>) {
    return this.inventoryService.update(parseInt(id, 10), body);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Eliminar ítem de inventario por ID' })
  @ApiResponse({ status: 200, description: 'Ítem eliminado' })
  @ApiResponse({ status: 404, description: 'Ítem no encontrado' })
  async delete(@Param('id') id: string) {
    return this.inventoryService.delete(parseInt(id, 10));
  }
}
