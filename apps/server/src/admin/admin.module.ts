import { Module } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminResolver } from './admin.resolver';
import { PrismaService } from '../prisma/prisma.service';
import { EscrowModule } from '../escrow/escrow.module';

@Module({
  imports: [EscrowModule],
  providers: [AdminService, AdminResolver, PrismaService],
  exports: [AdminService],
})
export class AdminModule {}