import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import * as amqp from 'amqplib';
import { InventoryService } from '../../services/inventory.service.js';

/**
 * Consumidor de eventos de préstamos.
 * Escucha eventos de préstamo creado y devuelto para ajustar el stock disponible.
 */
@Injectable()
export class LoanConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(LoanConsumer.name);
  private connection: any = null;
  private channel: any = null;

  constructor(private readonly inventoryService: InventoryService) {}

  async onModuleInit() {
    // Conectar a RabbitMQ en segundo plano sin bloquear el arranque de la API.
    void this.initRabbitMQ().catch((error) => {
      this.logger.warn('RabbitMQ no disponible al iniciar, consumer de préstamos desactivado', String(error));
    });
  }

  private async initRabbitMQ() {
    if (process.env.RABBITMQ_DISABLED === 'true') {
      this.logger.log('RabbitMQ desactivado; consumer de préstamos no iniciado');
      return;
    }

    const url = `amqp://${process.env.RABBITMQ_USER ?? 'admin'}:${process.env.RABBITMQ_PASSWORD ?? 'admin'}@${process.env.RABBITMQ_HOST ?? 'localhost'}:${process.env.RABBITMQ_PORT ?? 5672}`;
    this.connection = await amqp.connect(url);
    this.channel = await this.connection.createChannel();

    await this.channel.assertExchange('loan.events', 'topic', { durable: true });

    // Cola para préstamos creados (salida de ítem)
    const queueCheckout = await this.channel.assertQueue('loan.checkout', { durable: true });
    await this.channel.bindQueue(queueCheckout.queue, 'loan.events', 'loan.created');

    // Cola para préstamos devueltos
    const queueReturned = await this.channel.assertQueue('loan.returned', { durable: true });
    await this.channel.bindQueue(queueReturned.queue, 'loan.events', 'loan.returned');

    // Consumir préstamos creados
    this.channel.consume(queueCheckout.queue, async (msg: any) => {
      if (msg) {
        try {
          const content = JSON.parse(msg.content.toString());
          this.logger.log(`Préstamo creado: ítem ${content.inventory_id}, persona ${content.person_id}`);
          this.channel?.ack(msg);
        } catch (error) {
          this.logger.error('Error procesando loan.created', String(error));
          this.channel?.nack(msg, false, false);
        }
      }
    });

    // Consumir préstamos devueltos -> incrementar stock
    this.channel.consume(queueReturned.queue, async (msg: any) => {
      if (msg) {
        try {
          const content = JSON.parse(msg.content.toString());
          this.logger.log(`Préstamo devuelto: ítem ${content.inventory_id}`);
          await this.inventoryService.incrementAvailable(content.inventory_id, 1);
          this.channel?.ack(msg);
        } catch (error) {
          this.logger.error('Error procesando loan.returned', String(error));
          this.channel?.nack(msg, false, false);
        }
      }
    });

    this.logger.log('Consumer de préstamos iniciado');
  }

  async onModuleDestroy() {
    try {
      await this.channel?.close();
      await this.connection?.close();
      this.logger.log('Consumer de préstamos detenido');
    } catch (error) {
      this.logger.error('Error deteniendo consumer de préstamos', String(error));
    }
  }
}
