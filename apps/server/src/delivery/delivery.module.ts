import { Module } from '@nestjs/common';
import { DeliveryService } from './delivery.service';
import { DeliveryResolver } from './delivery.resolver';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  providers: [DeliveryService, DeliveryResolver, PrismaService],
  exports: [DeliveryService],
})
export class DeliveryModule {}