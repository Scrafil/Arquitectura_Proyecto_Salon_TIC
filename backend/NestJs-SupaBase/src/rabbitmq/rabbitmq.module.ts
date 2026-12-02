import { Module, Global } from '@nestjs/common';
import { InventoryModule } from '../modules/inventory.module.js';
import { RabbitMQService } from './rabbitmq.service.js';
import { LoanConsumer } from './consumers/loan.consumer.js';
import { InventoryConsumer } from './consumers/inventory.consumer.js';

@Global()
@Module({
  imports: [InventoryModule],
  providers: [RabbitMQService, LoanConsumer, InventoryConsumer],
  exports: [RabbitMQService],
})
export class RabbitMQModule {}
