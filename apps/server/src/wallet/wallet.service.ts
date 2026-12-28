import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type CreditType =
  | 'DEPOSIT'
  | 'ESCROW_RELEASE'
  | 'REFUND'
  | 'TRANSFER'
  | 'COMMISSION'
  | 'PAYMENT'
  | 'RIDER_BONUS'
  | 'STAKE_DEPOSIT'
  | 'STAKE_SLASH'
  | 'LOSS_RESERVE_CREDIT'
  | 'LOSS_RESERVE_DEBIT'
  | 'LOYALTY_CREDIT'
  | 'BUYER_STAKE_CREDIT'
  | 'VOUCHER_CREDIT';

@Injectable()
export class WalletService {
  constructor(private prisma: PrismaService) {}

  private async getOrCreateWallet(userId: string) {
    try {
      return await this.prisma.wallet.create({ data: { userId } });
    } catch (e: any) {
      if (e?.code === 'P2002') {
        // Wallet already exists — someone else created it concurrently
        return await this.prisma.wallet.findUniqueOrThrow({ where: { userId } });
      }
      throw e;
    }
  }

  async getWallet(userId: string) {
    return this.getOrCreateWallet(userId);
  }

  async fundWallet(userId: string, amount: number, description?: string) {
    if (amount <= 0) throw new BadRequestException('Amount must be greater than 0');
    const wallet = await this.getOrCreateWallet(userId);
    const updated = await this.prisma.wallet.update({
      where: { id: wallet.id },
      data: { balance: { increment: amount } },
    });
    await this.prisma.transaction.create({
      data: {
        walletId: wallet.id,
        type: 'DEPOSIT',
        amount,
        description: description || 'Wallet funding',
        status: 'COMPLETED',
      },
    });
    return updated;
  }

  async debitWallet(userId: string, amount: number, description: string, referenceId?: string) {
    if (amount <= 0) throw new BadRequestException('Amount must be greater than 0');
    const wallet = await this.getOrCreateWallet(userId);
    if (wallet.balance < amount) throw new BadRequestException('Insufficient wallet balance');
    const updated = await this.prisma.wallet.update({
      where: { id: wallet.id },
      data: { balance: { decrement: amount } },
    });
    await this.prisma.transaction.create({
      data: {
        walletId: wallet.id,
        type: 'PAYMENT',
        amount,
        description,
        referenceId,
        status: 'COMPLETED',
      },
    });
    return updated;
  }

  async creditWallet(
    userId: string,
    amount: number,
    description: string,
    referenceId?: string,
    type: CreditType = 'DEPOSIT',
  ) {
    if (amount <= 0) throw new BadRequestException('Amount must be greater than 0');
    const wallet = await this.getOrCreateWallet(userId);
    const updated = await this.prisma.wallet.update({
      where: { id: wallet.id },
      data: { balance: { increment: amount } },
    });
    await this.prisma.transaction.create({
      data: {
        walletId: wallet.id,
        type,
        amount,
        description,
        referenceId,
        status: 'COMPLETED',
      },
    });
    return updated;
  }

  async redeemVoucher(userId: string, amount: number, referenceId?: string) {
    if (amount <= 0) throw new BadRequestException('Amount must be greater than 0');
    const wallet = await this.getOrCreateWallet(userId);
    if (wallet.voucherBalance < amount) {
      throw new BadRequestException(
        `Insufficient voucher balance. Available: ${wallet.voucherBalance}`,
      );
    }
    const updated = await this.prisma.wallet.update({
      where: { id: wallet.id },
      data: {
        voucherBalance: { decrement: amount },
        balance: { increment: amount },
      },
    });
    await this.prisma.transaction.create({
      data: {
        walletId: wallet.id,
        type: 'TRANSFER',
        amount,
        description: `Voucher redeemed${referenceId ? ` for ${referenceId}` : ''}`,
        referenceId,
        status: 'COMPLETED',
      },
    });
    return updated;
  }

  async getTransactions(userId: string) {
    const wallet = await this.getOrCreateWallet(userId);
    return this.prisma.transaction.findMany({
      where: { walletId: wallet.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}