/* eslint-disable @typescript-eslint/no-redundant-type-constituents */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqplib';
import { RabbitMqQueueEnums } from './enum/rabbitMq-enums';

@Injectable()
export class RabbitMQConfig {
  private connection: any = null;
  private channel: any = null;

  constructor(private readonly configService: ConfigService) {}

  //write the connection code

  async connect() {
    try {
      const url = this.configService.get('RABBITMQ_URL') || 'amqp://localhost';
      this.connection = await amqp.connect(url);
      this.channel = await this.connection.createChannel();

      await this.channel.assertQueue(RabbitMqQueueEnums.VIDEO_PROCESSING);
      await this.channel.assertQueue(RabbitMqQueueEnums.THUMBNAIL_GENERATION);
      await this.channel.assertQueue(RabbitMqQueueEnums.TRANSACTION_PROCESSING);
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  //publish to queues
  async publishToQueue(queueName: string, message: any) {
    try {
      if (this.channel) {
        this.channel.sendToQueue(
          queueName,
          Buffer.from(JSON.stringify(message)),
        );
      }
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  //subscribe to queues
  async subscribeToQueue(queueName: string, callback: (msg: any) => void) {
    try {
      if (this.channel) {
        await this.channel.assertQueue(queueName);
        await this.channel.consume(
          queueName,
          (msg: any) => {
            if (msg) {
              const message = JSON.parse(msg.content.toString());
              callback(message);
            }
          },
          { noAck: true },
        );
      }
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  //close connection

  async closeConnection() {
    try {
      await this.channel?.close();
    } catch (error) {
      console.log(error);
      throw error;
    }
  }
}
