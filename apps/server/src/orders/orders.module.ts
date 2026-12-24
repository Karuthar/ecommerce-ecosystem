import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrdersResolver } from './orders.resolver';
import { PrismaService } from '../prisma/prisma.service';
import { PricingModule } from '../pricing/pricing.module';

@Module({
  imports: [PricingModule],
  providers: [OrdersService, OrdersResolver, PrismaService],
  exports: [OrdersService],
})
export class OrdersModule {}