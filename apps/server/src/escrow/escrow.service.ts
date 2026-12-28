import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { PricingService } from '../pricing/pricing.service';

@Injectable()
export class EscrowService {
  constructor(
    private prisma: PrismaService,
    private walletService: WalletService,
    private pricing: PricingService,
  ) {}

  async ensureLossReserve() {
    let reserve = await this.prisma.lossReserve.findFirst();
    if (!reserve) reserve = await this.prisma.lossReserve.create({ data: {} });
    return reserve;
  }

  async createMarketplaceEscrow(userId: string, orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, escrow: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new BadRequestException('Not your order');
    if (order.escrow) throw new BadRequestException('Escrow already exists');

    await this.walletService.debitWallet(
      userId,
      order.totalAmount,
      `Escrow funding for order ${order.orderNumber}`,
      orderId,
    );

    const escrow = await this.prisma.escrow.create({
      data: {
        orderId,
        buyerId: userId,
        orderCategory: order.orderCategory,
        status: 'FUNDED',
        goodsAmount: order.goodsAmount,
        deliveryFee: order.deliveryFee,
        platformFee: order.platformFee,
        totalAmount: order.totalAmount,
        currency: order.currency,
      },
    });

    await this.prisma.order.update({
      where: { id: orderId },
      data: { isPaid: true, status: 'PROCESSING' },
    });

    return this.getEscrow(escrow.id);
  }

  async createErrandEscrow(userId: string, orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { escrow: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new BadRequestException('Not your order');
    if (order.orderType !== 'ERRAND') throw new BadRequestException('Not an errand order');
    if (order.escrow) throw new BadRequestException('Escrow already exists');

    await this.walletService.debitWallet(
      userId,
      order.totalAmount,
      `Errand escrow funding for order ${order.orderNumber}`,
      orderId,
    );

    const escrow = await this.prisma.escrow.create({
      data: {
        orderId,
        buyerId: userId,
        orderCategory: order.orderCategory,
        status: 'FUNDED',
        goodsAmount: order.goodsAmount,
        deliveryFee: order.deliveryFee,
        platformFee: order.platformFee,
        totalAmount: order.totalAmount,
        currency: order.currency,
      },
    });

    await this.prisma.order.update({
      where: { id: orderId },
      data: { isPaid: true, status: 'PROCESSING' },
    });

    return this.getEscrow(escrow.id);
  }

  async issueInvoice(userId: string, escrowId: string, goodsAmount: number, deliveryFee?: number) {
    const escrow = await this.prisma.escrow.findUnique({ where: { id: escrowId } });
    if (!escrow) throw new NotFoundException('Escrow not found');
    if (escrow.status !== 'FUNDED') {
      throw new BadRequestException(`Cannot invoice escrow in status ${escrow.status}`);
    }

    const order = await this.prisma.order.findUnique({ where: { id: escrow.orderId } });
    const delivery = deliveryFee ?? escrow.deliveryFee;

    let platformFee: number;
    let platformShare: number;
    let riderBonus: number;
    let riderStakeRetain: number;
    let lossReserve: number;
    let buyerLoyalty: number;
    let riderPayoutBase: number;
    let total: number;

    if (order && order.orderCategory === 'FAST_ERRAND') {
      const q = this.pricing.quoteFastErrand(goodsAmount, order.distanceKm);
      platformFee = q.platformShare + q.lossReserve + q.buyerLoyalty;
      platformShare = q.platformShare;
      riderBonus = 0;
      riderStakeRetain = q.riderStake;
      lossReserve = q.lossReserve;
      buyerLoyalty = q.buyerLoyalty;
      riderPayoutBase = q.riderPayout;
      total = q.totalAmount;
    } else {
      const q = this.pricing.quoteShopping(goodsAmount, order?.distanceKm ?? 0, order?.isPeak ?? false);
      platformFee = q.platformFee;
      platformShare = q.platformShare;
      riderBonus = q.riderBonus;
      riderStakeRetain = q.riderStakeRetain;
      lossReserve = q.lossReserveFee + q.lossReserveBase;
      buyerLoyalty = q.buyerLoyaltyBase;
      riderPayoutBase = q.riderPayoutBase;
      total = q.totalAmount;
    }

    const difference = Math.round((total - escrow.totalAmount) * 100) / 100;
    if (difference > 0) {
      await this.walletService.debitWallet(
        escrow.buyerId,
        difference,
        `Invoice top-up for order ${escrow.orderId}`,
        escrow.orderId,
      );
    }

    await this.prisma.escrow.update({
      where: { id: escrowId },
      data: {
        goodsAmount,
        deliveryFee: delivery,
        platformFee,
        platformShare,
        riderBonus,
        riderStakeRetain,
        lossReserve,
        buyerLoyalty,
        riderPayoutBase,
        totalAmount: total,
        status: 'INVOICED',
        invoiceIssuedAt: new Date(),
      },
    });

    await this.prisma.order.update({
      where: { id: escrow.orderId },
      data: {
        goodsAmount,
        deliveryFee: delivery,
        platformFee,
        totalAmount: total,
      },
    });

    return this.getEscrow(escrowId);
  }

  async acknowledgeInvoice(userId: string, escrowId: string) {
    const escrow = await this.prisma.escrow.findUnique({
      where: { id: escrowId },
      include: { order: { include: { items: { include: { product: true } }, delivery: true } } },
    });
    if (!escrow) throw new NotFoundException('Escrow not found');
    if (escrow.buyerId !== userId) throw new BadRequestException('Only buyer can acknowledge');
    if (escrow.status !== 'INVOICED') throw new BadRequestException('No invoice to acknowledge');

    const order = escrow.order;
    const payees: {
      userId: string;
      amount: number;
      role: 'SELLER' | 'RIDER' | 'PLATFORM' | 'RIDER_BONUS' | 'RIDER_STAKE' | 'LOSS_RESERVE' | 'BUYER_LOYALTY' | 'INSURANCE';
    }[] = [];

    if (order.orderType === 'MARKETPLACE' && order.items.length > 0) {
      const sellerId = order.items[0].product?.sellerId;
      if (sellerId) payees.push({ userId: sellerId, amount: escrow.goodsAmount, role: 'SELLER' });
    }

    const riderId = order.delivery?.riderId;

    // ERRAND: rider gets the goods amount to shop with (no seller exists for errands)
    if (order.orderType === 'ERRAND' && riderId && escrow.goodsAmount > 0) {
      payees.push({ userId: riderId, amount: escrow.goodsAmount, role: 'RIDER' });
    }

    if (riderId && escrow.riderPayoutBase > 0) {
      payees.push({ userId: riderId, amount: escrow.riderPayoutBase, role: 'RIDER' });
    }
    if (riderId && escrow.riderBonus > 0) {
      payees.push({ userId: riderId, amount: escrow.riderBonus, role: 'RIDER_BONUS' });
    }
    if (riderId && escrow.riderStakeRetain > 0) {
      payees.push({ userId: riderId, amount: escrow.riderStakeRetain, role: 'RIDER_STAKE' });
    }

    const admin = await this.prisma.user.findFirst({ where: { role: 'ADMIN' } });
    if (admin && escrow.platformShare > 0) {
      payees.push({ userId: admin.id, amount: escrow.platformShare, role: 'PLATFORM' });
    }
    if (admin && escrow.lossReserve > 0) {
      payees.push({ userId: admin.id, amount: escrow.lossReserve, role: 'LOSS_RESERVE' });
    }
    if (escrow.buyerLoyalty > 0) {
      payees.push({ userId: escrow.buyerId, amount: escrow.buyerLoyalty, role: 'BUYER_LOYALTY' });
    }

    await this.prisma.escrowPayee.createMany({
      data: payees.map((p) => ({ escrowId, ...p })),
    });

    await this.prisma.escrow.update({
      where: { id: escrowId },
      data: { status: 'ACKNOWLEDGED', invoiceAcknowledgedAt: new Date() },
    });

    return this.getEscrow(escrowId);
  }

  async releaseSellerAndPlatform(userId: string, escrowId: string) {
    const escrow = await this.prisma.escrow.findUnique({
      where: { id: escrowId },
      include: { payees: true, order: { include: { delivery: true } } },
    });
    if (!escrow) throw new NotFoundException('Escrow not found');
    if (escrow.buyerId !== userId) throw new BadRequestException('Only buyer can release');

    const riderId = escrow.order.delivery?.riderId;
    const riderProfile = riderId
      ? await this.prisma.riderProfile.findUnique({ where: { userId: riderId } })
      : null;

    for (const p of escrow.payees) {
      if (p.released) continue;
      if (p.role === 'RIDER' || p.role === 'RIDER_BONUS' || p.role === 'RIDER_STAKE') {
        if (!riderProfile || riderProfile.tier === 'STARTER') continue;
      }
      if (p.role === 'LOSS_RESERVE') {
        await this.creditLossReserve(p.amount);
        await this.prisma.escrowPayee.update({
          where: { id: p.id },
          data: { released: true, releasedAt: new Date() },
        });
        continue;
      }
      if (p.role === 'BUYER_LOYALTY') {
        await this.creditLoyalty(p.userId, p.amount, escrow.orderId);
        await this.prisma.escrowPayee.update({
          where: { id: p.id },
          data: { released: true, releasedAt: new Date() },
        });
        continue;
      }
      await this.walletService.creditWallet(
        p.userId,
        p.amount,
        `Escrow release for order ${escrow.orderId}`,
        escrow.orderId,
        p.role === 'PLATFORM' ? 'COMMISSION' : p.role === 'RIDER_BONUS' ? 'RIDER_BONUS' : 'ESCROW_RELEASE',
      );
      await this.prisma.escrowPayee.update({
        where: { id: p.id },
        data: { released: true, releasedAt: new Date() },
      });
    }

    await this.prisma.escrow.update({
      where: { id: escrowId },
      data: { status: 'SELLER_RELEASED', sellerReleasedAt: new Date() },
    });

    return this.getEscrow(escrowId);
  }

  async confirmDelivery(userId: string, escrowId: string) {
    const escrow = await this.prisma.escrow.findUnique({
      where: { id: escrowId },
      include: { payees: true, order: { include: { delivery: true } } },
    });
    if (!escrow) throw new NotFoundException('Escrow not found');
    if (escrow.buyerId !== userId) throw new BadRequestException('Only buyer can confirm');

    const riderId = escrow.order.delivery?.riderId;
    const riderProfile = riderId
      ? await this.prisma.riderProfile.findUnique({ where: { userId: riderId } })
      : null;

    for (const p of escrow.payees) {
      if (p.released) continue;
      if (p.role !== 'RIDER' && p.role !== 'RIDER_BONUS' && p.role !== 'RIDER_STAKE') continue;
      await this.walletService.creditWallet(
        p.userId,
        p.amount,
        `Escrow release for order ${escrow.orderId}`,
        escrow.orderId,
        p.role === 'RIDER_BONUS' ? 'RIDER_BONUS' : 'ESCROW_RELEASE',
      );
      await this.prisma.escrowPayee.update({
        where: { id: p.id },
        data: { released: true, releasedAt: new Date() },
      });
    }

    if (riderProfile) {
      await this.prisma.riderProfile.update({
        where: { userId: riderId },
        data: {
          heldOrderCount: { decrement: 1 },
          heldEarnings: { decrement: escrow.deliveryFee },
        },
      });
    }

    await this.prisma.escrow.update({
      where: { id: escrowId },
      data: { status: 'RELEASED', releasedAt: new Date(), riderReleasedAt: new Date() },
    });

    await this.prisma.order.update({
      where: { id: escrow.orderId },
      data: {
        status: 'COMPLETED',
        isDelivered: true,
        deliveredAt: new Date(),
        completedAt: new Date(),
      },
    });

    return this.getEscrow(escrowId);
  }

  async releaseEscrow(userId: string, escrowId: string) {
    await this.releaseSellerAndPlatform(userId, escrowId);
    return this.confirmDelivery(userId, escrowId);
  }

  private async creditLossReserve(amount: number) {
    const reserve = await this.ensureLossReserve();
    await this.prisma.lossReserve.update({
      where: { id: reserve.id },
      data: { balance: { increment: amount } },
    });
  }

  private async creditLoyalty(userId: string, amount: number, referenceId: string) {
    let w;
    try {
      w = await this.prisma.wallet.create({ data: { userId } });
    } catch (e: any) {
      if (e?.code === 'P2002') {
        w = await this.prisma.wallet.findUniqueOrThrow({ where: { userId } });
      } else {
        throw e;
      }
    }

    const newBalance = Math.round((w.loyaltyBalance + amount) * 100) / 100;

    await this.prisma.wallet.update({
      where: { id: w.id },
      data: { loyaltyBalance: newBalance },
    });

    await this.prisma.transaction.create({
      data: {
        walletId: w.id,
        type: 'LOYALTY_CREDIT',
        amount,
        description: `Buyer loyalty credit for order ${referenceId}`,
        referenceId,
        status: 'COMPLETED',
      },
    });

    // Every 1,000 loyalty → 500 voucher + 500 buyer stake (atomic)
    const wholeThousand = Math.floor(newBalance / 1000);
    const previousThousand = Math.floor((newBalance - amount) / 1000);

    if (wholeThousand > previousThousand) {
      const milestones = wholeThousand - previousThousand;
      for (let i = 0; i < milestones; i++) {
        await this.prisma.wallet.update({
          where: { id: w.id },
          data: {
            loyaltyBalance: { decrement: 1000 },
            voucherBalance: { increment: 500 },
            buyerStakeBalance: { increment: 500 },
          },
        });
        await this.prisma.transaction.create({
          data: {
            walletId: w.id,
            type: 'VOUCHER_CREDIT',
            amount: 500,
            description: `Buyer shopping voucher credit (1,000 loyalty milestone)`,
            referenceId,
            status: 'COMPLETED',
          },
        });
        await this.prisma.transaction.create({
          data: {
            walletId: w.id,
            type: 'BUYER_STAKE_CREDIT',
            amount: 500,
            description: `Buyer stake milestone credit (1,000 loyalty milestone)`,
            referenceId,
            status: 'COMPLETED',
          },
        });
      }
    }
  }

  async disputeEscrow(userId: string, escrowId: string, reason: string) {
    const escrow = await this.prisma.escrow.findUnique({ where: { id: escrowId } });
    if (!escrow) throw new NotFoundException('Escrow not found');
    if (escrow.buyerId !== userId) throw new BadRequestException('Only buyer can dispute');
    if (!['FUNDED', 'INVOICED', 'ACKNOWLEDGED'].includes(escrow.status)) {
      throw new BadRequestException(`Cannot dispute escrow in status ${escrow.status}`);
    }

    await this.prisma.escrow.update({
      where: { id: escrowId },
      data: { status: 'DISPUTED', disputedAt: new Date(), releaseConditions: { reason } },
    });
    return this.getEscrow(escrowId);
  }

  async resolveEscrow(escrowId: string, refundBuyer: boolean) {
    const escrow = await this.prisma.escrow.findUnique({
      where: { id: escrowId },
      include: { payees: true },
    });
    if (!escrow) throw new NotFoundException('Escrow not found');
    if (escrow.status !== 'DISPUTED') throw new BadRequestException('Not disputed');

    if (refundBuyer) {
      await this.walletService.creditWallet(
        escrow.buyerId,
        escrow.totalAmount,
        `Escrow refund for order ${escrow.orderId}`,
        escrow.orderId,
        'REFUND',
      );
    } else {
      for (const p of escrow.payees) {
        if (p.released) continue;
        if (p.role === 'LOSS_RESERVE') {
          await this.creditLossReserve(p.amount);
        } else if (p.role === 'BUYER_LOYALTY') {
          await this.creditLoyalty(p.userId, p.amount, escrow.orderId);
        } else {
          await this.walletService.creditWallet(
            p.userId,
            p.amount,
            `Escrow release after dispute for order ${escrow.orderId}`,
            escrow.orderId,
            p.role === 'PLATFORM' ? 'COMMISSION' : 'ESCROW_RELEASE',
          );
        }
        await this.prisma.escrowPayee.update({
          where: { id: p.id },
          data: { released: true, releasedAt: new Date() },
        });
      }
    }

    await this.prisma.escrow.update({
      where: { id: escrowId },
      data: { status: refundBuyer ? 'CANCELLED' : 'RELEASED', resolvedAt: new Date() },
    });

    return this.getEscrow(escrowId);
  }

  async absorbTheft(orderId: string, amountLost: number, riderId: string) {
    const rider = await this.prisma.riderProfile.findUnique({ where: { userId: riderId } });
    let remaining = amountLost;

    if (rider && rider.stakeBalance > 0) {
      const slash = Math.min(rider.stakeBalance, remaining);
      await this.prisma.riderProfile.update({
        where: { userId: riderId },
        data: { stakeBalance: { decrement: slash } },
      });
      await this.walletService.debitWallet(
        riderId,
        slash,
        `Stake slash — theft on order ${orderId}`,
        orderId,
      );
      remaining = Math.round((remaining - slash) * 100) / 100;
    }

    if (remaining > 0) {
      const reserve = await this.ensureLossReserve();
      const cover = Math.min(reserve.balance, remaining);
      await this.prisma.lossReserve.update({
        where: { id: reserve.id },
        data: { balance: { decrement: cover } },
      });
      remaining = Math.round((remaining - cover) * 100) / 100;
    }

    return { amountLost, riderSlashed: amountLost - remaining, reserveCovered: remaining };
  }

  async getEscrow(escrowId: string) {
    const escrow = await this.prisma.escrow.findUnique({
      where: { id: escrowId },
      include: { payees: true },
    });
    if (!escrow) throw new NotFoundException('Escrow not found');
    return escrow;
  }

  async myEscrows(userId: string) {
    return this.prisma.escrow.findMany({
      where: { OR: [{ buyerId: userId }, { payees: { some: { userId } } }] },
      include: { payees: true },
      orderBy: { createdAt: 'desc' },
    });
  }
}