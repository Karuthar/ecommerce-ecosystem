import { Module } from '@nestjs/common';
import { EscrowService } from './escrow.service';
import { EscrowResolver } from './escrow.resolver';
import { PrismaService } from '../prisma/prisma.service';
import { WalletModule } from '../wallet/wallet.module';

@Module({
  imports: [WalletModule],
  providers: [EscrowService, EscrowResolver, PrismaService],
  exports: [EscrowService],
})
export class EscrowModule {}