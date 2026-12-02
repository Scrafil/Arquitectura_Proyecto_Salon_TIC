import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import * as amqp from 'amqplib';

/**
 * Servicio de conexión y publicación de eventos hacia RabbitMQ.
 * Se utiliza para desacoplar eventos del salón TIC (préstamos, stock, devoluciones).
 */
@Injectable()
export class RabbitMQService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMQService.name);
  private connection: any = null;
  private channel: any = null;

  async onModuleInit() {
    if (process.env.RABBITMQ_DISABLED === 'true') {
      this.logger.log('RabbitMQ desactivado por configuración');
      return;
    }

    // Conectar a RabbitMQ en segundo plano sin bloquear el arranque de la API.
    // Si no hay broker disponible, la API sigue funcionando y los eventos se descartan con advertencia.
    void this.connectRabbitMQ().catch((error) => {
      this.logger.warn('RabbitMQ no disponible al iniciar, eventos desactivados', String(error));
    });
  }

  private async connectRabbitMQ() {
    const username = process.env.RABBITMQ_USER;
    const password = process.env.RABBITMQ_PASSWORD;
    if (!username || !password) {
      this.logger.warn('RabbitMQ no conectado: configure credenciales o desactive el broker');
      return;
    }

    const url = `amqp://${encodeURIComponent(username)}:${encodeURIComponent(password)}@${process.env.RABBITMQ_HOST ?? 'localhost'}:${process.env.RABBITMQ_PORT ?? 5672}`;
    this.connection = await amqp.connect(url);
    this.channel = await this.connection.createChannel();

    // Exchanges
    await this.channel.assertExchange('stock.events', 'topic', { durable: true });
    await this.channel.assertExchange('loan.events', 'topic', { durable: true });

    this.logger.log('Conectado a RabbitMQ exitosamente');
  }

  async onModuleDestroy() {
    try {
      await this.channel?.close();
      await this.connection?.close();
      this.logger.log('Conexión a RabbitMQ cerrada');
    } catch (error) {
      this.logger.error('Error cerrando RabbitMQ', String(error));
    }
  }

  /**
   * Publica un evento en un exchange topic.
   */
  async publish(exchange: string, routingKey: string, message: any): Promise<void> {
    if (!this.channel) {
      this.logger.warn('Canal de RabbitMQ no disponible, evento no publicado');
      return;
    }

    const payload = Buffer.from(JSON.stringify(message));
    this.channel.publish(exchange, routingKey, payload, { persistent: true });
    this.logger.debug(`Evento publicado: ${exchange}.${routingKey}`);
  }

  /**
   * Publica un evento de stock registrado.
   */
  async publishStockRegistered(message: any) {
    await this.publish('stock.events', 'stock.registered', message);
  }

  /**
   * Publica un evento de préstamo creado (salida de ítem).
   */
  async publishLoanCreated(message: any) {
    await this.publish('loan.events', 'loan.created', message);
  }

  /**
   * Publica un evento de préstamo devuelto.
   */
  async publishLoanReturned(message: any) {
    await this.publish('loan.events', 'loan.returned', message);
  }

  /**
   * Publica un evento de préstamo vencido.
   */
  async publishLoanOverdue(message: any) {
    await this.publish('loan.events', 'loan.overdue', message);
  }
}
