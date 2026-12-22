import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WalletService {
  constructor(private prisma: PrismaService) {}

  private async getOrCreateWallet(userId: string) {
    let wallet = await this.prisma.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      wallet = await this.prisma.wallet.create({
        data: { userId },
      });
    }

    return wallet;
  }

  async getWallet(userId: string) {
    return this.getOrCreateWallet(userId);
  }

  async fundWallet(userId: string, amount: number, description?: string) {
    if (amount <= 0) {
      throw new BadRequestException('Amount must be greater than 0');
    }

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
    if (amount <= 0) {
      throw new BadRequestException('Amount must be greater than 0');
    }

    const wallet = await this.getOrCreateWallet(userId);

    if (wallet.balance < amount) {
      throw new BadRequestException('Insufficient wallet balance');
    }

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

  async creditWallet(userId: string, amount: number, description: string, referenceId?: string, type: 'DEPOSIT' | 'ESCROW_RELEASE' | 'REFUND' | 'TRANSFER' = 'DEPOSIT') {
    if (amount <= 0) {
      throw new BadRequestException('Amount must be greater than 0');
    }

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

  async getTransactions(userId: string) {
    const wallet = await this.getOrCreateWallet(userId);

    return this.prisma.transaction.findMany({
      where: { walletId: wallet.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}