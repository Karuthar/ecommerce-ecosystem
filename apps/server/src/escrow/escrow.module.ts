import { Module } from '@nestjs/common';
import { EscrowService } from './escrow.service';
import { EscrowResolver } from './escrow.resolver';
import { PrismaService } from '../prisma/prisma.service';
import { WalletModule } from '../wallet/wallet.module';
import { PricingModule } from '../pricing/pricing.module';

@Module({
  imports: [WalletModule, PricingModule],
  providers: [EscrowService, EscrowResolver, PrismaService],
  exports: [EscrowService],
})
export class EscrowModule {}