import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import * as amqp from 'amqplib';

/**
 * Consumidor de eventos de inventario.
 * Escucha eventos de stock registrado para notificar disponibilidad.
 */
@Injectable()
export class InventoryConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(InventoryConsumer.name);
  private connection: any = null;
  private channel: any = null;

  async onModuleInit() {
    // Conectar a RabbitMQ en segundo plano sin bloquear el arranque de la API.
    void this.initRabbitMQ().catch((error) => {
      this.logger.warn('RabbitMQ no disponible al iniciar, consumer de inventario desactivado', String(error));
    });
  }

  private async initRabbitMQ() {
    if (process.env.RABBITMQ_DISABLED === 'true') {
      this.logger.log('RabbitMQ desactivado; consumer de inventario no iniciado');
      return;
    }

    const url = `amqp://${process.env.RABBITMQ_USER ?? 'admin'}:${process.env.RABBITMQ_PASSWORD ?? 'admin'}@${process.env.RABBITMQ_HOST ?? 'localhost'}:${process.env.RABBITMQ_PORT ?? 5672}`;
    this.connection = await amqp.connect(url);
    this.channel = await this.connection.createChannel();

    await this.channel.assertExchange('stock.events', 'topic', { durable: true });

    const queue = await this.channel.assertQueue('inventory.stock.registered', { durable: true });
    await this.channel.bindQueue(queue.queue, 'stock.events', 'stock.registered');

    this.channel.consume(queue.queue, async (msg: any) => {
      if (msg) {
        try {
          const content = JSON.parse(msg.content.toString());
          this.logger.log(`Nuevo stock registrado: ${content.name} (cantidad: ${content.total_quantity})`);
          this.channel?.ack(msg);
        } catch (error) {
          this.logger.error('Error procesando stock.registered', String(error));
          this.channel?.nack(msg, false, false);
        }
      }
    });

    this.logger.log('Consumer de inventario iniciado');
  }

  async onModuleDestroy() {
    try {
      await this.channel?.close();
      await this.connection?.close();
      this.logger.log('Consumer de inventario detenido');
    } catch (error) {
      this.logger.error('Error deteniendo consumer de inventario', String(error));
    }
  }
}
